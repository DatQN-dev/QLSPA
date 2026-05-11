import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Logger,
  Put,
  UseGuards,
} from '@nestjs/common';

import { ThietLapService } from './thiet_lap.service';
import { SpaSetting } from '../../models/spa_setting.model';
import { JwtAuthGuard } from '../login/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('thiet-lap')
export class ThietLapController {
  private readonly logger = new Logger(ThietLapController.name);

  constructor(private readonly thietLapService: ThietLapService) {}

  /**
   * GET /thiet-lap
   * Lấy toàn bộ cài đặt chung của Spa
   * Không cần auth → chatbot và trang public cũng cần dùng
   */
  @Get()
  async getSettings() {
    this.logger.log('Đang lấy cài đặt Spa...');

    const data = await this.thietLapService.getSettings();

    return {
      message: 'Lấy cài đặt thành công',
      data,
    };
  }

  /**
   * PUT /thiet-lap
   * Cập nhật cài đặt chung — chỉ Admin trở lên
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  @Put()
  async updateSettings(@Body() body: Record<string, unknown>) {
    this.logger.log('Đang cập nhật cài đặt Spa...');

    // Validate bằng Joi (dùng fork để tất cả field optional khi update)
    const updateSchema = SpaSetting.VALIDATE_SCHEMA.fork(
      Object.keys(SpaSetting.SCHEMA),
      (schema) => schema.optional(),
    );

    const { error, value } = updateSchema.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new BadRequestException({
        message: 'Dữ liệu cài đặt không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const data = await this.thietLapService.updateSettings(value);

    return {
      message: 'Cập nhật cài đặt thành công',
      data,
    };
  }
}
