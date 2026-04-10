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
import { LichHenService } from './lich_hen.service';
import { MomoService } from './momo.service'; // Bổ sung import MomoService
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
    private readonly momoService: MomoService,
  ) {}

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

  @Post('thanh-toan-momo')
  async thanhToanMomo(@Body() body: { idLichHen: number; soTien: number }) {
    this.logger.log(
      `Yêu cầu thanh toán MoMo cho lịch hẹn ID: ${body.idLichHen}`,
    );

    if (!body.idLichHen || !body.soTien) {
      throw new BadRequestException('Vui lòng truyền idLichHen và soTien');
    }

    const maDonHang = `LH_${body.idLichHen}_${Date.now()}`;
    const thongTin = `Khach hang dat coc lich hen ID ${body.idLichHen}`;

    const result = await this.momoService.taoLinkThanhToanMomo(
      maDonHang,
      body.soTien,
      thongTin,
    );

    return {
      message: 'Tạo link thành công',
      payUrl: result.payUrl,
    };
  }

  @Post('momo-webhook')
  async momoWebhook(@Body() body: any) {
    this.logger.log('MoMo IPN Webhook gọi về hệ thống:', body);

    // Nếu resultCode = 0 nghĩa là thanh toán thành công
    if (body.resultCode === 0) {
      // Logic bóc tách ID lịch hẹn từ maDonHang (VD: LH_1_171123456)
      const parts = body.orderId.split('_');
      const idLichHen = Number(parts[1]);

      if (!isNaN(idLichHen)) {
        // Cập nhật trạng thái lịch hẹn sang DEPOSITED
        await this.lichHenService.update(idLichHen, {
          TRANG_THAI: AppointmentStatus.DEPOSITED,
        });
        this.logger.log(
          `Đã cập nhật lịch hẹn ${idLichHen} sang trạng thái DEPOSITED`,
        );
      }
    }

    // MoMo yêu cầu phải trả về status 200 để xác nhận đã nhận được thông báo
    return { message: 'Received Webhook' };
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
}
