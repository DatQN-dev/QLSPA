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

import { BlogService } from './blog.service';
import { Blog } from '../../models/blog.model';
import { JwtAuthGuard } from '../login/jwt-auth.guard';

interface BlogFilters {
  search?: string;
  visibleOnly?: boolean;
}

@Controller('blog')
export class BlogController {
  private readonly logger = new Logger(BlogController.name);

  constructor(private readonly blogService: BlogService) {}

  @Get()
  async findAllPublic() {
    return this.blogService.findAllPublic();
  }

  @Get('slug/:slug')
  async getBySlug(@Param('slug') slug: string) {
    const result = await this.blogService.getBySlug(slug);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy blog với slug là ${slug}`);
    }

    return result;
  }

  // =========================
  // ADMIN APIs
  // =========================

  @Get('paginate')
  async paginate(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '5',
    @Query('search') search?: string,
    @Query('visibleOnly') visibleOnly?: string,
  ) {
    const paging = {
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 5,
    };

    const filters: BlogFilters = {
      search,
      visibleOnly:
        visibleOnly !== undefined ? visibleOnly === 'true' : undefined,
    };

    return this.blogService.paginate(filters, paging);
  }

  @Get('id/:id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    const result = await this.blogService.getById(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy blog với ID là ${id}`);
    }

    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  @UseInterceptors(
    FileInterceptor('HINH_ANH', {
      storage: diskStorage({
        destination: './uploads/blog',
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
    this.logger.log('Đang tạo mới blog...');

    const payload = {
      ...body,
      HINH_ANH_URL: file ? `/uploads/blog/${file.filename}` : null,
    };

    const { error, value } = Blog.VALIDATE_SCHEMA.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new BadRequestException({
        message: 'Dữ liệu blog không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    return await this.blogService.create(value);
  }

  @UseGuards(JwtAuthGuard)
  @Put(':id')
  @UseInterceptors(
    FileInterceptor('HINH_ANH', {
      storage: diskStorage({
        destination: './uploads/blog',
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
    this.logger.log(`Đang cập nhật blog ID: ${id}`);

    const payload = {
      ...body,
      ...(file ? { HINH_ANH_URL: `/uploads/blog/${file.filename}` } : {}),
    };

    const updateSchema = Blog.VALIDATE_SCHEMA.fork(
      Object.keys(Blog.SCHEMA),
      (schema) => schema.optional(),
    );

    const { error, value } = updateSchema.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new BadRequestException({
        message: 'Dữ liệu cập nhật blog không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const updatedData = await this.blogService.update(id, value);

    if (!updatedData) {
      throw new NotFoundException(
        `Không tìm thấy blog với ID là ${id} để cập nhật`,
      );
    }

    return {
      message: 'Cập nhật blog thành công',
      data: updatedData,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    const result = await this.blogService.remove(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy blog ID là ${id}`);
    }

    return {
      message: `Xóa thành công blog ID là ${id}`,
    };
  }
}
