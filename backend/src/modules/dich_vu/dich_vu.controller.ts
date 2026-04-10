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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';

import { DichVuService } from './dich_vu.service';
import { DichVu } from '../../models/dich_vu.model';
import { JwtAuthGuard } from '../login/jwt-auth.guard';

interface DichVuFilters {
  search?: string;
  loaiId?: string;
}

@Controller('dich-vu')
export class DichVuController {
  private readonly logger = new Logger(DichVuController.name);

  constructor(private readonly dichVuService: DichVuService) {}

  @Get('paginate')
  async paginate(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '5',
    @Query('search') search?: string,
    @Query('loai_id') loaiId?: string,
  ) {
    const paging = {
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 5,
    };

    const filters: DichVuFilters = { search, loaiId };

    return this.dichVuService.paginate(filters, paging);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  @UseInterceptors(
    FileInterceptor('HINH_ANH', {
      storage: diskStorage({
        destination: './uploads/dich-vu',
        filename: (_req, file, cb) => {
          const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async create(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: Record<string, unknown>,
  ) {
    this.logger.log('Đang tạo mới dịch vụ...');

    const payload = {
      ...body,
      HINH_ANH_URL: file ? `/uploads/dich-vu/${file.filename}` : null,
    };

    const { error, value } = DichVu.VALIDATE_SCHEMA.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new BadRequestException({
        message: 'Dữ liệu dịch vụ không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    return await this.dichVuService.create(value);
  }

  @Get(':id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    const result = await this.dichVuService.getById(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy dịch vụ với ID là ${id}`);
    }

    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Put(':id')
  @UseInterceptors(
    FileInterceptor('HINH_ANH', {
      storage: diskStorage({
        destination: './uploads/dich-vu',
        filename: (_req, file, cb) => {
          const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async update(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: Record<string, unknown>,
  ) {
    this.logger.log(`Đang cập nhật dịch vụ ID: ${id}`);

    const payload = {
      ...body,
      ...(file ? { HINH_ANH_URL: `/uploads/dich-vu/${file.filename}` } : {}),
    };

    const updateSchema = DichVu.VALIDATE_SCHEMA.fork(
      Object.keys(DichVu.SCHEMA),
      (schema) => schema.optional(),
    );

    const { error, value } = updateSchema.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new BadRequestException({
        message: 'Dữ liệu cập nhật không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const updatedData = await this.dichVuService.update(id, value);

    if (!updatedData) {
      throw new NotFoundException(
        `Không tìm thấy dịch vụ với ID là ${id} để cập nhật`,
      );
    }

    return {
      message: 'Cập nhật dịch vụ thành công',
      data: updatedData,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    const result = await this.dichVuService.remove(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy dịch vụ ID là ${id}`);
    }

    return {
      message: `Xóa thành công dịch vụ ID là ${id}`,
    };
  }
}
