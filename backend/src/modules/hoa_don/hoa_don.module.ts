import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { HoaDonController } from './hoa_don.controller';
import { HoaDonService } from './hoa_don.service';
import { HoaDon } from 'src/models/hoa_don.model';
import { HoaDonSanPham } from 'src/models/hoa_don_san_pham.model';
import { KhuyenMai } from 'src/models/khuyen_mai.model';
import { SanPham } from 'src/models/san_pham.model';

@Module({
  controllers: [HoaDonController],
  providers: [HoaDonService],
  imports: [
    SequelizeModule.forFeature([HoaDon, HoaDonSanPham, KhuyenMai, SanPham]),
  ],
})
export class HoaDonModule {}
