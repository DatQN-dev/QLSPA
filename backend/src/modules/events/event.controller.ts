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

import { SuKienService } from './event.service';
import { SuKien } from '../../models/su_kien.model';
import { JwtAuthGuard } from '../login/jwt-auth.guard';

interface SuKienFilters {
  search?: string;
}

@Controller('su-kien')
export class SuKienController {
  private readonly logger = new Logger(SuKienController.name);

  constructor(private readonly suKienService: SuKienService) {}

  @Get('paginate')
  async paginate(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('search') search?: string,
  ) {
    const paging = {
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 10,
    };

    const filters: SuKienFilters = { search };

    return this.suKienService.paginate(filters, paging);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  @UseInterceptors(
    FileInterceptor('ANH_SU_KIEN', {
      storage: diskStorage({
        destination: './uploads/su-kien',
        filename: (_req, file, callback) => {
          const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e9);
          callback(null, `${uniqueName}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (_req, file, callback) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
          return callback(
            new BadRequestException(
              'Chỉ chấp nhận file ảnh jpg, jpeg, png, webp',
            ),
            false,
          );
        }
        callback(null, true);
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
    this.logger.log('Đang tạo mới sự kiện...');

    if (file) {
      body = {
        ...body,
        ANH_SU_KIEN: `/uploads/su-kien/${file.filename}`,
      };
    }

    const { error, value } = SuKien.VALIDATE_SCHEMA.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      this.logger.error(`Validation failed: ${error.message}`);
      throw new BadRequestException({
        message: 'Dữ liệu sự kiện không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    return await this.suKienService.create(value);
  }

  @Get(':id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang lấy chi tiết sự kiện ID: ${id}`);

    const result = await this.suKienService.getById(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy sự kiện với ID là ${id}`);
    }

    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Put(':id')
  @UseInterceptors(
    FileInterceptor('ANH_SU_KIEN', {
      storage: diskStorage({
        destination: './uploads/su-kien',
        filename: (_req, file, callback) => {
          const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e9);
          callback(null, `${uniqueName}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (_req, file, callback) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
          return callback(
            new BadRequestException(
              'Chỉ chấp nhận file ảnh jpg, jpeg, png, webp',
            ),
            false,
          );
        }
        callback(null, true);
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
    this.logger.log(`Đang cập nhật sự kiện ID: ${id}`);

    if (file) {
      body = {
        ...body,
        ANH_SU_KIEN: `/uploads/su-kien/${file.filename}`,
      };
    }

    const updateSchema = SuKien.VALIDATE_SCHEMA.fork(
      Object.keys(SuKien.SCHEMA),
      (schema) => schema.optional(),
    );

    const { error, value } = updateSchema.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      this.logger.error(`Validation failed: ${error.message}`);
      throw new BadRequestException({
        message: 'Dữ liệu cập nhật sự kiện không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const updatedData = await this.suKienService.update(id, value);

    if (!updatedData) {
      throw new NotFoundException(
        `Không tìm thấy sự kiện với ID là ${id} để cập nhật`,
      );
    }

    return {
      message: 'Cập nhật sự kiện thành công',
      data: updatedData,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    this.logger.log(`Đang xóa sự kiện ID: ${id}`);

    const result = await this.suKienService.remove(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy sự kiện ID là ${id}`);
    }

    return {
      message: `Xóa thành công sự kiện ID là ${id}`,
    };
  }
}
