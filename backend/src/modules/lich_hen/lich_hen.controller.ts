import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import * as crypto from 'crypto';
import * as qs from 'qs';
import { LichHenService } from './lich_hen.service';
import { VnpayService } from './vnpay.service';
import { AppointmentStatus, LichHen } from '../../models/lich_hen.model';
import { JwtAuthGuard } from '../login/jwt-auth.guard';

interface LichHenFilters {
  search?: string;
  TRANG_THAI?: AppointmentStatus;
  KHACH_HANG_ID?: number;
}

@Controller('lich-hen')
export class LichHenController {
  private readonly logger = new Logger(LichHenController.name);

  constructor(
    private readonly lichHenService: LichHenService,
    private readonly vnpayService: VnpayService,
  ) {}

  // ===========================================================================
  // 1. CÁC ROUTE TĨNH (STATIC ROUTES) - LUÔN PHẢI ĐẶT LÊN TRÊN CÙNG
  // ===========================================================================

  @Get('paginate')
  async paginate(
    @Query('page') page = '1',
    @Query('limit') limit = '5',
    @Query('search') search?: string,
    @Query('TRANG_THAI') TRANG_THAI?: AppointmentStatus,
    @Query('khachHangId') khachHangId?: string,
  ) {
    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (Number.isNaN(pageNumber) || pageNumber < 1) {
      throw new BadRequestException('page phải là số nguyên lớn hơn 0');
    }

    if (Number.isNaN(limitNumber) || limitNumber < 1) {
      throw new BadRequestException('limit phải là số nguyên lớn hơn 0');
    }

    if (TRANG_THAI && !Object.values(AppointmentStatus).includes(TRANG_THAI)) {
      throw new BadRequestException(
        `TRANG_THAI không hợp lệ. Chỉ chấp nhận: ${Object.values(AppointmentStatus).join(', ')}`,
      );
    }

    const paging = {
      page: pageNumber,
      limit: limitNumber,
    };

    const filters: LichHenFilters = {
      search,
      TRANG_THAI,
      KHACH_HANG_ID: khachHangId ? Number(khachHangId) : undefined,
    };

    return this.lichHenService.paginate(filters, paging);
  }

  @Get('notifications')
  async notificationList(@Query('limit') limit = '6') {
    const limitNumber = Number(limit);

    if (Number.isNaN(limitNumber) || limitNumber < 1) {
      throw new BadRequestException('limit phải là số nguyên lớn hơn 0');
    }

    return this.lichHenService.notificationList({
      limit: String(limitNumber),
    });
  }

  @Get('notifications/count')
  async notificationCount() {
    return this.lichHenService.notificationCount();
  }

  @Get('nhan-vien-kha-dung')
  async getAvailableStaff(
    @Query('ngayHen') ngayHen: string,
    @Query('gioBatDau') gioBatDau: string,
    @Query('gioKetThuc') gioKetThuc: string,
    @Query('lichHenId') lichHenId?: string,
  ) {
    if (!ngayHen || !gioBatDau || !gioKetThuc) {
      throw new BadRequestException(
        'Vui lòng truyền đủ ngayHen, gioBatDau, gioKetThuc',
      );
    }

    return this.lichHenService.getAvailableStaff(
      ngayHen,
      gioBatDau,
      gioKetThuc,
      lichHenId ? Number(lichHenId) : undefined,
    );
  }

  @Get('tra-cuu')
  async traCuuLichHen(@Query('sdt') sdt: string) {
    this.logger.log(`Đang tra cứu lịch hẹn với SĐT: ${sdt}`);
    if (!sdt) {
      throw new BadRequestException(
        'Vui lòng cung cấp số điện thoại để tra cứu',
      );
    }

    return this.lichHenService.traCuuTheoSdt(sdt);
  }

  // ✅ Đã dời vnpay-ipn lên đây (trên :id)
  @Get('vnpay-ipn')
  async vnpayIpn(@Query() query: any) {
    this.logger.log('VNPAY IPN đang gọi để cập nhật Database...');

    const secureHash = query['vnp_SecureHash'];

    const vnp_Params = { ...query };
    delete vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHashType'];

    const sortedParams = this.sortObject(vnp_Params);
    const secretKey = process.env.VNP_HASH_SECRET;

    if (!secretKey) {
      this.logger.error('Lỗi: Chưa cấu hình VNP_HASH_SECRET trong file .env');
      return { RspCode: '99', Message: 'Missing configuration' };
    }

    const signData = qs.stringify(sortedParams, { encode: false });
    const hmac = crypto.createHmac('sha512', secretKey);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    if (secureHash === signed) {
      const parts = query['vnp_TxnRef']?.split('_');
      const idLichHen = Number(parts?.[1]);

      const lichHen = await this.lichHenService.getById(idLichHen);

      if (!lichHen) {
        return { RspCode: '01', Message: 'Order not found' };
      }

      if (lichHen.TRANG_THAI === AppointmentStatus.DEPOSITED) {
        return { RspCode: '02', Message: 'Order already confirmed' };
      }

      if (
        query['vnp_ResponseCode'] === '00' ||
        query['vnp_TransactionStatus'] === '00'
      ) {
        await this.lichHenService.update(idLichHen, {
          TRANG_THAI: AppointmentStatus.DEPOSITED,
        });
        this.logger.log(
          `✅ [IPN] Đã cập nhật lịch hẹn ${idLichHen} sang DEPOSITED`,
        );
      } else {
        this.logger.log(
          `❌ [IPN] Giao dịch thất bại cho lịch hẹn ${idLichHen}`,
        );
      }

      return { RspCode: '00', Message: 'Confirm Success' };
    } else {
      this.logger.error('❌ [IPN] Sai chữ ký bảo mật từ VNPAY!');
      return { RspCode: '97', Message: 'Invalid Checksum' };
    }
  }

  @Get('vnpay-return')
  async vnpayReturn(@Query() query: any) {
    this.logger.log('Đang xác thực giao dịch từ Frontend...');

    const secureHash = query['vnp_SecureHash'];

    const vnp_Params = { ...query };
    delete vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHashType'];

    const sortedParams = this.sortObject(vnp_Params);
    const secretKey = process.env.VNP_HASH_SECRET;

    if (!secretKey) {
      this.logger.error('Lỗi: Chưa cấu hình VNP_HASH_SECRET trong file .env');
      throw new BadRequestException('Lỗi cấu hình hệ thống');
    }

    const signData = qs.stringify(sortedParams, { encode: false });
    const hmac = crypto.createHmac('sha512', secretKey);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    if (secureHash === signed) {
      if (query['vnp_ResponseCode'] === '00') {
        const parts = query['vnp_TxnRef']?.split('_');
        const idLichHen = Number(parts?.[1]);

        if (!isNaN(idLichHen)) {
          await this.lichHenService.update(idLichHen, {
            TRANG_THAI: AppointmentStatus.DEPOSITED,
          });
          this.logger.log(
            `✅ Đã cập nhật lịch hẹn ${idLichHen} sang trạng thái DEPOSITED`,
          );
        }

        return { success: true, message: 'Giao dịch thành công' };
      }

      return {
        success: false,
        message: 'Thanh toán bị hủy hoặc có lỗi xảy ra',
      };
    } else {
      this.logger.error('❌ Phát hiện nghi vấn giả mạo URL thanh toán!');
      throw new BadRequestException({
        success: false,
        message: 'Sai chữ ký bảo mật',
      });
    }
  }

  // ===========================================================================
  // 2. CÁC ROUTE POST/PUT KHÔNG BỊ ĐỤNG CHẠM THAM SỐ
  // ===========================================================================

  @Post('thanh-toan-vnpay')
  async thanhToanVnpay(@Body() body: { idLichHen: number; soTien: number }) {
    this.logger.log(
      `Yêu cầu thanh toán VNPay cho lịch hẹn ID: ${body.idLichHen}`,
    );

    if (!body.idLichHen || !body.soTien) {
      throw new BadRequestException('Vui lòng truyền idLichHen và soTien');
    }

    const maDonHang = body.idLichHen.toString();
    const thongTin = `Khach hang dat coc lich hen ID ${body.idLichHen}`;

    const result = await this.vnpayService.taoLinkThanhToanVnpay(
      maDonHang,
      body.soTien,
      thongTin,
    );

    return {
      message: 'Tạo link thanh toán VNPay thành công',
      payUrl: result.payUrl,
    };
  }

  @Post()
  async create(@Body() body: Record<string, unknown>) {
    this.logger.log('Đang tạo mới lịch hẹn...');

    const createSchema = LichHen.VALIDATE_SCHEMA.fork(
      ['MA_LICH_HEN'],
      (schema) => schema.optional(),
    );

    const { error, value } = createSchema.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      this.logger.error(`Validation failed: ${error.message}`);
      throw new BadRequestException({
        message: 'Dữ liệu lịch hẹn không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    return await this.lichHenService.create(value as any);
  }

  // ===========================================================================
  // 3. CÁC ROUTE ĐỘNG CÓ THAM SỐ (DYNAMIC ROUTES) - ĐỂ DƯỚI CÙNG
  // ===========================================================================

  @Get('tai-khoan/:taiKhoanId')
  async getHistoryByTaiKhoan(
    @Param('taiKhoanId', ParseIntPipe) taiKhoanId: number,
  ) {
    this.logger.log(
      `Đang lấy lịch sử đặt lịch cho Tài khoản ID: ${taiKhoanId}`,
    );
    return await this.lichHenService.getHistoryByTaiKhoanId(taiKhoanId);
  }

  @Put('notifications/:id/read')
  async markAsRead(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang đánh dấu đã đọc cho lịch hẹn ID: ${id}`);

    const result = await this.lichHenService.markAsRead(id);

    if (!result) {
      throw new NotFoundException(
        `Không tìm thấy thông báo cho lịch hẹn ID: ${id}`,
      );
    }

    return { message: 'Đã đánh dấu đã đọc' };
  }

  // ⚠️ Lưu ý: Route ':id' này bắt mọi thứ, nên phải luôn nằm ở cuối cùng của các GET request
  @Get(':id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang lấy chi tiết lịch hẹn ID: ${id}`);

    const result = await this.lichHenService.getById(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy lịch hẹn với ID là ${id}`);
    }

    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Record<string, unknown>,
  ) {
    this.logger.log(`Đang cập nhật lịch hẹn ID: ${id}`);

    const { error, value } = LichHen.UPDATE_VALIDATE_SCHEMA.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      this.logger.error(`Update validation failed: ${error.message}`);
      throw new BadRequestException({
        message: 'Dữ liệu cập nhật lịch hẹn không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const updatedData = await this.lichHenService.update(id, value);

    if (!updatedData) {
      throw new NotFoundException(
        `Không tìm thấy lịch hẹn với ID là ${id} để cập nhật`,
      );
    }

    return {
      message: 'Cập nhật lịch hẹn thành công',
      data: updatedData,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang xóa lịch hẹn ID: ${id}`);

    const result = await this.lichHenService.remove(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy lịch hẹn với ID là ${id}`);
    }

    return {
      message: `Xóa thành công lịch hẹn ID là ${id}`,
    };
  }

  // Hàm hỗ trợ sắp xếp các thuộc tính theo chuẩn VNPay
  private sortObject(obj: Record<string, any>): Record<string, any> {
    const sorted: Record<string, any> = {};
    const keys = Object.keys(obj).sort();
    for (const key of keys) {
      sorted[key] = encodeURIComponent(String(obj[key])).replace(/%20/g, '+');
    }
    return sorted;
  }
}
