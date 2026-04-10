import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { LichLamViecService } from './lich_lam_viec.service';
import { JwtAuthGuard } from '../login/jwt-auth.guard';

@Controller('lich-lam-viec')
export class LichLamViecController {
  constructor(private readonly lichLamViecService: LichLamViecService) {}

  // Bắt buộc phải đính kèm Token ở Header (Frontend đang làm rất tốt việc này)
  @UseGuards(JwtAuthGuard)
  @Get()
  async layDanhSach(@Req() req: any) {
    // req.user chính là payload của JWT đã được Guard giải mã
    const userHienTai = req.user;

    const data = await this.lichLamViecService.layDanhSachLich(userHienTai);

    return {
      statusCode: 200,
      message: 'Lấy danh sách lịch làm việc thành công',
      data: data,
    };
  }
}
