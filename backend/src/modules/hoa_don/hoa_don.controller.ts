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

import { HoaDonService } from './hoa_don.service';
import type { CreateHoaDonDto, UpdateHoaDonDto } from './dto/hoa_don.dto';
import { JwtAuthGuard } from '../login/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('hoa-don')
export class HoaDonController {
  private readonly logger = new Logger(HoaDonController.name);

  constructor(private readonly hoaDonService: HoaDonService) {}

  @Get()
  async paginate(
    @Query('page') page = '1',
    @Query('limit') limit = '10',
    @Query('search') search?: string,
  ) {
    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      throw new BadRequestException('page phải là số nguyên lớn hơn 0');
    }

    if (!Number.isInteger(limitNumber) || limitNumber < 1) {
      throw new BadRequestException('limit phải là số nguyên lớn hơn 0');
    }

    return this.hoaDonService.paginate(
      { search },
      { page: pageNumber, limit: limitNumber },
    );
  }

  @Get(':id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    const result = await this.hoaDonService.getById(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy hóa đơn với ID là ${id}`);
    }

    return result;
  }

  @Post()
  async create(@Body() body: CreateHoaDonDto) {
    this.logger.log('Đang tạo hóa đơn');

    if (!body?.DANH_SACH_SAN_PHAM || !Array.isArray(body.DANH_SACH_SAN_PHAM)) {
      throw new BadRequestException('DANH_SACH_SAN_PHAM là bắt buộc');
    }

    const result = await this.hoaDonService.create(body);

    return {
      message: 'Tạo hóa đơn thành công',
      data: result,
    };
  }

  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateHoaDonDto,
  ) {
    this.logger.log(`Đang cập nhật hóa đơn ID: ${id}`);

    if (!body?.DANH_SACH_SAN_PHAM || !Array.isArray(body.DANH_SACH_SAN_PHAM)) {
      throw new BadRequestException('DANH_SACH_SAN_PHAM là bắt buộc');
    }

    const result = await this.hoaDonService.update(id, body);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy hóa đơn với ID là ${id}`);
    }

    return {
      message: 'Cập nhật hóa đơn thành công',
      data: result,
    };
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    const result = await this.hoaDonService.remove(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy hóa đơn với ID là ${id}`);
    }

    return {
      message: `Xóa thành công hóa đơn ID là ${id}`,
    };
  }
}
