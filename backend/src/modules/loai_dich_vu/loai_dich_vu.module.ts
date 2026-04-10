import { Module } from '@nestjs/common';
import { LoaiDichVuService } from './loai_dich_vu.service';
import { LoaiDichVuController } from './loai_dich_vu.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { LoaiDichVu } from 'src/models/loai_dich_vu.model';
// Đã xóa import NhatKyModule dư thừa ở đây

@Module({
  controllers: [LoaiDichVuController],
  providers: [LoaiDichVuService],
  imports: [SequelizeModule.forFeature([LoaiDichVu])],
  exports: [SequelizeModule],
})
export class LoaiDichVuModule {}
