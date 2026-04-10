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
  Req,
  DefaultValuePipe,
  UnauthorizedException, // Bổ sung thư viện này
} from '@nestjs/common';
import { LoaiDichVuService } from './loai_dich_vu.service';
import { LoaiDichVu } from '../../models/loai_dich_vu.model';
import { JwtAuthGuard } from '../login/jwt-auth.guard';

interface LoaiDichVuFilters {
  search?: string;
}

@Controller('loai-dich-vu')
export class LoaiDichVuController {
  private readonly logger = new Logger(LoaiDichVuController.name);

  constructor(private readonly loaiDichVuService: LoaiDichVuService) {}

  private getUserId(req: any): number {
    const userId =
      req.user?.ID || req.user?.id || req.user?.userId || req.user?.sub;

    if (!userId) {
      this.logger.error(
        'Không tìm thấy thông tin ID trong Token (req.user):',
        req.user,
      );
      throw new UnauthorizedException(
        'Không thể xác định danh tính người dùng từ token.',
      );
    }

    return userId;
  }

  @Get()
  async findAll(@Query('search') search?: string) {
    this.logger.log(
      `Đang lấy danh sách loại dịch vụ${search ? ` với từ khóa: ${search}` : ''}`,
    );

    const filters: LoaiDichVuFilters = { search };
    return await this.loaiDichVuService.findAll(filters);
  }

  @Get('paginate')
  async paginate(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('search') search?: string,
  ) {
    const paging = {
      page: Math.max(1, page),
      limit: Math.max(1, limit),
    };

    const filters: LoaiDichVuFilters = { search };
    return await this.loaiDichVuService.paginate(filters, paging);
  }

  @Get(':id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang lấy chi tiết loại dịch vụ ID: ${id}`);

    const result = await this.loaiDichVuService.getById(id);

    if (!result) {
      throw new NotFoundException(
        `Không tìm thấy loại dịch vụ với ID là ${id}`,
      );
    }

    return result;
  }

  // =======================================================
  // CÁC HÀM CÓ SỰ THAY ĐỔI DỮ LIỆU (CẦN GHI NHẬT KÝ)
  // =======================================================

  @UseGuards(JwtAuthGuard)
  @Post()
  async create(@Body() body: Record<string, unknown>, @Req() req: any) {
    this.logger.log('Đang tạo mới loại dịch vụ...');

    const { error, value } = LoaiDichVu.VALIDATE_SCHEMA.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      this.logger.error(`Validation failed: ${error.message}`);
      throw new BadRequestException({
        message: 'Dữ liệu loại dịch vụ không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    // 🚀 Trích xuất userId cực kỳ an toàn
    const userId = this.getUserId(req);
    const createdData = await this.loaiDichVuService.create(value, userId);

    return {
      message: 'Tạo loại dịch vụ thành công',
      data: createdData,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Record<string, unknown>,
    @Req() req: any,
  ) {
    this.logger.log(`Đang cập nhật loại dịch vụ ID: ${id}`);

    const updateSchema = LoaiDichVu.VALIDATE_SCHEMA.fork(
      Object.keys(LoaiDichVu.SCHEMA),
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

    // 🚀 Trích xuất userId cực kỳ an toàn
    const userId = this.getUserId(req);
    const updatedData = await this.loaiDichVuService.update(id, value, userId);

    if (!updatedData) {
      throw new NotFoundException(
        `Không tìm thấy loại dịch vụ với ID là ${id} để cập nhật`,
      );
    }

    return {
      message: 'Cập nhật loại dịch vụ thành công',
      data: updatedData,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    this.logger.log(`Đang xóa loại dịch vụ ID: ${id}`);

    // 🚀 Trích xuất userId cực kỳ an toàn
    const userId = this.getUserId(req);
    const result = await this.loaiDichVuService.remove(id, userId);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy loại dịch vụ ID là ${id}`);
    }

    return {
      message: `Xóa thành công loại dịch vụ ID là ${id}`,
    };
  }
}
