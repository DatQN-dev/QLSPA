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
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';

import { SanPhamService } from './san_pham.service';
import { SanPham } from '../../models/san_pham.model';

interface SanPhamFilters {
  search?: string;
}

function normalizeFilename(filename: string) {
  const ext = extname(filename);
  const name = filename
    .replace(ext, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .toLowerCase();

  return `${Date.now()}-${name}${ext}`;
}

@Controller('san-pham')
export class SanPhamController {
  private readonly logger = new Logger(SanPhamController.name);

  constructor(private readonly sanPhamService: SanPhamService) {}

  @Get()
  async paginate(
    @Query('page') page = '1',
    @Query('limit') limit = '5',
    @Query('search') search?: string,
  ) {
    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (Number.isNaN(pageNumber) || pageNumber < 1) {
      throw new BadRequestException('page phải là số nguyên lớn hơn 0');
    }

    if (Number.isNaN(limitNumber) || limitNumber < 1) {
      throw new BadRequestException('limit phải là số nguyên lớn hơn 0');
    }

    const paging = {
      page: pageNumber,
      limit: limitNumber,
    };

    const filters: SanPhamFilters = { search };

    return this.sanPhamService.paginate(filters, paging);
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('HINH_ANH', {
      storage: diskStorage({
        destination: './uploads/san-pham',
        filename: (_req, file, cb) => {
          cb(null, normalizeFilename(file.originalname));
        },
      }),
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(
            new BadRequestException('Chỉ chấp nhận file hình ảnh'),
            false,
          );
        }
        cb(null, true);
      },
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  async create(
    @Body() body: Record<string, unknown>,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    this.logger.log('Đang tạo mới sản phẩm...');

    const payload: Record<string, unknown> = { ...body };

    if (file) {
      payload.HINH_ANH = `/uploads/san-pham/${file.filename}`;
    }

    const { error, value } = SanPham.VALIDATE_SCHEMA.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      this.logger.error(`Validation failed: ${error.message}`);
      throw new BadRequestException({
        message: 'Dữ liệu sản phẩm không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    return await this.sanPhamService.create(value);
  }

  @Get(':id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang lấy chi tiết sản phẩm ID: ${id}`);

    const result = await this.sanPhamService.getById(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy sản phẩm với ID là ${id}`);
    }

    return result;
  }

  @Put(':id')
  @UseInterceptors(
    FileInterceptor('HINH_ANH', {
      storage: diskStorage({
        destination: './uploads/san-pham',
        filename: (_req, file, cb) => {
          cb(null, normalizeFilename(file.originalname));
        },
      }),
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(
            new BadRequestException('Chỉ chấp nhận file hình ảnh'),
            false,
          );
        }
        cb(null, true);
      },
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Record<string, unknown>,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    this.logger.log(`Đang cập nhật sản phẩm ID: ${id}`);

    const payload: Record<string, unknown> = { ...body };

    if (file) {
      payload.HINH_ANH = `/uploads/san-pham/${file.filename}`;
    }

    const { error, value } = SanPham.UPDATE_VALIDATE_SCHEMA.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      this.logger.error(`Validation failed: ${error.message}`);
      throw new BadRequestException({
        message: 'Dữ liệu cập nhật sản phẩm không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const updatedData = await this.sanPhamService.update(id, value);

    if (!updatedData) {
      throw new NotFoundException(
        `Không tìm thấy sản phẩm với ID là ${id} để cập nhật`,
      );
    }

    return {
      message: 'Cập nhật sản phẩm thành công',
      data: updatedData,
    };
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang xóa sản phẩm ID: ${id}`);

    const result = await this.sanPhamService.remove(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy sản phẩm ID là ${id}`);
    }

    return {
      message: `Xóa thành công sản phẩm ID là ${id}`,
    };
  }
}
