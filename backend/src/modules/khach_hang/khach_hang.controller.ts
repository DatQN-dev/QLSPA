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
import { KhachHangService } from './khach_hang.service';
import { KhachHang } from '../../models/khach_hang.model';
import { JwtAuthGuard } from '../login/jwt-auth.guard';

interface KhachHangFilters {
  search?: string;
  status?: string;
}

@Controller('khach-hang')
export class KhachHangController {
  private readonly logger = new Logger(KhachHangController.name);

  constructor(private readonly khachHangService: KhachHangService) {}

  @Get('paginate')
  async paginate(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '5',
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    const paging = {
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 5,
    };

    const filters: KhachHangFilters = { search, status };

    return this.khachHangService.paginate(filters, paging);
  }

  @Post()
  async create(@Body() body: Record<string, unknown>) {
    this.logger.log('Đang tạo mới khách hàng...');

    const createSchema = KhachHang.VALIDATE_SCHEMA.fork(
      ['MA_KHACH_HANG'],
      (schema) => schema.optional(),
    );

    const { error, value } = createSchema.validate(body, {
      abortEarly: false,
      stripUnknown: true, // Xóa các trường không có trong Schema (kể cả TAI_KHOAN_ID)
    });

    if (error) {
      this.logger.error(`Validation failed: ${error.message}`);
      throw new BadRequestException({
        message: 'Dữ liệu khách hàng không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    // --- SỬA CHUẨN: Lấy lại TAI_KHOAN_ID từ body gốc ghép vào dữ liệu cuối cùng ---
    const finalData = {
      ...value,
      TAI_KHOAN_ID: body.TAI_KHOAN_ID,
    };

    return await this.khachHangService.create(finalData);
  }

  @Get(':id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang lấy chi tiết khách hàng ID: ${id}`);

    const result = await this.khachHangService.getById(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy khách hàng với ID là ${id}`);
    }
    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Record<string, unknown>,
  ) {
    this.logger.log(`Đang cập nhật khách hàng ID: ${id}`);

    const updateSchema = KhachHang.VALIDATE_SCHEMA.fork(
      Object.keys(KhachHang.SCHEMA),
      (schema) => schema.optional(),
    );

    const { error, value } = updateSchema.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new BadRequestException({
        message: 'Dữ liệu cập nhật không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    // --- SỬA CHUẨN: Giữ lại TAI_KHOAN_ID khi cập nhật (phòng hờ) ---
    const finalData = {
      ...value,
      TAI_KHOAN_ID: body.TAI_KHOAN_ID,
    };

    const updatedData = await this.khachHangService.update(id, finalData);

    if (!updatedData) {
      throw new NotFoundException(
        `Không tìm thấy khách hàng với ID là ${id} để cập nhật`,
      );
    }

    return {
      message: 'Cập nhật khách hàng thành công',
      data: updatedData,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang xóa khách hàng ID: ${id}`);

    const result = await this.khachHangService.remove(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy khách hàng ID là ${id}`);
    }

    return {
      message: `Xóa thành công khách hàng ID là ${id}`,
    };
  }
}
