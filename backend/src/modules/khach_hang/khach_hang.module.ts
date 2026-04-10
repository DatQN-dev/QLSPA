import { Module } from '@nestjs/common';
import { KhachHangService } from './khach_hang.service';
import { KhachHangController } from './khach_hang.controller';
import { KhachHang } from 'src/models/khach_hang.model';
import { SequelizeModule } from '@nestjs/sequelize';

@Module({
  controllers: [KhachHangController],
  providers: [KhachHangService],
  imports: [SequelizeModule.forFeature([KhachHang])],
})
export class KhachHangModule {}
