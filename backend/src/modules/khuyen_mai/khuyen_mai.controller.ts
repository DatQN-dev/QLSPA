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
import { KhuyenMaiService } from './khuyen_mai.service';
import { KhuyenMai } from '../../models/khuyen_mai.model';
import { JwtAuthGuard } from '../login/jwt-auth.guard';

interface KhuyenMaiFilters {
  search?: string;
  status?: string;
}

@UseGuards(JwtAuthGuard)
@Controller('khuyen-mai')
export class KhuyenMaiController {
  private readonly logger = new Logger(KhuyenMaiController.name);

  constructor(private readonly khuyenMaiService: KhuyenMaiService) {}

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

    const filters: KhuyenMaiFilters = { search, status };

    return this.khuyenMaiService.paginate(filters, paging);
  }

  @Get('valid/:khachHangId')
  async getValidPromotionsForCustomer(
    @Param('khachHangId', ParseIntPipe) khachHangId: number,
  ) {
    this.logger.log(
      `Đang kiểm tra khuyến mãi hợp lệ cho Khách hàng ID: ${khachHangId}`,
    );
    return await this.khuyenMaiService.getValidPromotions(khachHangId);
  }

  @Post()
  async create(@Body() body: Record<string, unknown>) {
    this.logger.log('Đang tạo mới khuyến mãi...');

    const { error, value } = KhuyenMai.VALIDATE_SCHEMA.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      this.logger.error(`Validation failed: ${error.message}`);
      throw new BadRequestException({
        message: 'Dữ liệu khuyến mãi không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    return await this.khuyenMaiService.create(value);
  }

  @Get(':id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang lấy chi tiết khuyến mãi ID: ${id}`);

    const result = await this.khuyenMaiService.getById(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy khuyến mãi với ID là ${id}`);
    }

    return result;
  }

  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Record<string, unknown>,
  ) {
    this.logger.log(`Đang cập nhật khuyến mãi ID: ${id}`);

    const updateSchema = KhuyenMai.VALIDATE_SCHEMA.fork(
      Object.keys(KhuyenMai.SCHEMA),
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

    const updatedData = await this.khuyenMaiService.update(id, value);

    if (!updatedData) {
      throw new NotFoundException(
        `Không tìm thấy khuyến mãi với ID là ${id} để cập nhật`,
      );
    }

    return {
      message: 'Cập nhật khuyến mãi thành công',
      data: updatedData,
    };
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang xóa khuyến mãi ID: ${id}`);

    const result = await this.khuyenMaiService.remove(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy khuyến mãi ID là ${id}`);
    }

    return {
      message: `Xóa thành công khuyến mãi ID là ${id}`,
    };
  }
}
