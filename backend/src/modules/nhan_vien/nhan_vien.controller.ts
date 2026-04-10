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
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as Joi from 'joi';

import { NhanVienService } from './nhan_vien.service';
import { NhanVien } from '../../models/nhan_vien.model';
import { JwtAuthGuard } from '../login/jwt-auth.guard'; // Đảm bảo đường dẫn này đúng với project của bạn
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';

interface NhanVienFilters {
  search?: string;
  role?: string;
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

@Controller('nhan-vien')
export class NhanVienController {
  private readonly logger = new Logger(NhanVienController.name);

  constructor(private readonly nhanVienService: NhanVienService) {}

  @Roles('super_admin', 'admin', 'staff')
  @Get('paginate')
  async paginate(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '5',
    @Query('search') search?: string,
    @Query('role') role?: string,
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

    const filters: NhanVienFilters = { search, role };

    return this.nhanVienService.paginate(filters, paging);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @Get(':id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang lấy chi tiết nhân viên ID: ${id}`);

    const result = await this.nhanVienService.getById(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy nhân viên với ID là ${id}`);
    }

    return result;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @Post()
  @UseInterceptors(
    FileInterceptor('HINH_ANH', {
      storage: diskStorage({
        destination: './uploads/nhan-vien',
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
    @Req() req: any,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    this.logger.log('Đang tạo mới nhân viên...');

    const payload: Record<string, unknown> = { ...body };

    delete payload.HINH_ANH;

    if (file) {
      payload.HINH_ANH = `/uploads/nhan-vien/${file.filename}`;
    } else {
      payload.HINH_ANH = null;
    }

    const { error, value } = NhanVien.VALIDATE_SCHEMA.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      this.logger.error(`Validation failed: ${error.message}`);
      throw new BadRequestException({
        message: 'Dữ liệu nhân viên không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    return await this.nhanVienService.create(value, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard) // ĐÃ KHÓA
  @Roles('super_admin')
  @Put(':id')
  @UseInterceptors(
    FileInterceptor('HINH_ANH', {
      storage: diskStorage({
        destination: './uploads/nhan-vien',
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
    @Req() req: any,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    this.logger.log(`Đang cập nhật nhân viên ID: ${id}`);

    const payload: Record<string, unknown> = { ...body };

    delete payload.HINH_ANH;

    if (file) {
      payload.HINH_ANH = `/uploads/nhan-vien/${file.filename}`;
    }

    const updateSchema = Joi.object({
      MA_NHAN_VIEN: Joi.string().trim(),
      HO_TEN: Joi.string().trim(),
      SO_DIEN_THOAI: Joi.string().trim().allow(null, ''),
      EMAIL: Joi.string().email().allow(null, ''),
      HINH_ANH: Joi.string().trim().allow('', null),
      GIOI_TINH: Joi.boolean().allow(null),
      DANG_HOAT_DONG: Joi.boolean(),
      VAI_TRO: Joi.string().trim().allow(null, ''),
    }).min(1);

    const { error, value } = updateSchema.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      this.logger.error(`Validation failed: ${error.message}`);
      throw new BadRequestException({
        message: 'Dữ liệu cập nhật không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const updatedData = await this.nhanVienService.update(id, value, req.user);

    if (!updatedData) {
      throw new NotFoundException(
        `Không tìm thấy nhân viên với ID là ${id} để cập nhật`,
      );
    }

    return {
      message: 'Cập nhật nhân viên thành công',
      data: updatedData,
    };
  }

  @UseGuards(JwtAuthGuard, RolesGuard) // ĐÃ KHÓA
  @Roles('super_admin')
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    this.logger.log(`Đang xóa nhân viên ID: ${id}`);

    const result = await this.nhanVienService.remove(id, req.user);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy nhân viên ID là ${id}`);
    }

    return {
      message: `Xóa thành công nhân viên ID là ${id}`,
    };
  }
}
