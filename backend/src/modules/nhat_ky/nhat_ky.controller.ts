import {
  Controller,
  Get,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { NhatKyService } from './nhat_ky.service';
import { JwtAuthGuard } from '../login/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';

@Controller('nhat-ky')
export class NhatKyController {
  constructor(private readonly nhatKyService: NhatKyService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @Get()
  async layDanhSach(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('all') all?: string, // THÊM DÒNG NÀY
  ) {
    // Kiểm tra xem frontend có gửi ?all=true không
    const isGetAll = all === 'true';

    const pageNumber = Math.max(1, page);
    // Nếu lấy tất cả thì gán limit = 0 (để service tự hiểu)
    const limitNumber = isGetAll ? 0 : Math.max(1, limit);

    // Truyền thêm biến isGetAll xuống Service
    return await this.nhatKyService.layDanhSachNhatKy(
      pageNumber,
      limitNumber,
      isGetAll,
    );
  }
}
