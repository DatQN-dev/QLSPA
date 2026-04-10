import { Module } from '@nestjs/common';
import { NhanVienService } from './nhan_vien.service';
import { NhanVienController } from './nhan_vien.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { NhanVien } from 'src/models/nhan_vien.model';
import { TaiKhoan } from 'src/models/tai_khoan.model';

@Module({
  controllers: [NhanVienController],
  providers: [NhanVienService],
  imports: [SequelizeModule.forFeature([NhanVien, TaiKhoan])],
})
export class NhanVienModule {}
