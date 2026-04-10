import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { JwtModule } from '@nestjs/jwt';

import { AuthController } from './auth.controller';
import { TaiKhoanService } from './auth.service';
import { TaiKhoan } from '../../models/tai_khoan.model';
import { NhatKyHoatDong } from '../../models/nhat-ky-hoat-dong.model';
import { JwtStrategy } from './jwt.strategy';
import { NhanVien } from 'src/models/nhan_vien.model';

@Module({
  imports: [
    // 1. Khai báo các model để Service có thể thao tác với Database
    SequelizeModule.forFeature([TaiKhoan, NhatKyHoatDong, NhanVien]),

    // 2. Cấu hình JWT để tạo và xác thực Token
    JwtModule.register({
      secret:
        process.env.JWT_SECRET || 'chuoi_khoa_bi_mat_spa_sieu_bao_mat_123!@#',
      signOptions: { expiresIn: '1d' }, // Token có hiệu lực trong 1 ngày
    }),
  ],
  controllers: [AuthController],
  providers: [TaiKhoanService, JwtStrategy],

  // 3. XUẤT (Export) để các Module khác có thể dùng lại Guards và Service
  exports: [TaiKhoanService, JwtModule],
})
export class AuthModule {}
