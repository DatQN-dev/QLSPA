import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { HoaDonController } from './hoa_don.controller';
import { HoaDonService } from './hoa_don.service';
import { HoaDon } from 'src/models/hoa_don.model';
import { HoaDonSanPham } from 'src/models/hoa_don_san_pham.model';
import { KhuyenMai } from 'src/models/khuyen_mai.model';
import { KhoHangHoa } from 'src/models/kho_hang_hoa.model';
import { LichHen } from 'src/models/lich_hen.model';
import { KhoVatTuModule } from '../kho_vat_tu/kho_vat_tu.module';

@Module({
  controllers: [HoaDonController],
  providers: [HoaDonService],
  imports: [
    SequelizeModule.forFeature([
      HoaDon,
      HoaDonSanPham,
      KhuyenMai,
      KhoHangHoa,
      LichHen,
    ]),
    KhoVatTuModule,
  ],
})
export class HoaDonModule {}
