import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { KhoHangHoaController } from './kho_vat_tu.controller';
import { KhoHangHoaService } from './kho_vat_tu.service';

import { KhoHangHoa } from 'src/models/kho_hang_hoa.model';
import { DichVuVatTu } from 'src/models/dich_vu_vat_tu.model';
import { LichSuNhapXuat } from 'src/models/lich_su_nhap_xuat.model';
import { DichVu } from 'src/models/dich_vu.model';
import { NhaPhanPhoi } from 'src/models/nha_phan_phoi.model';

@Module({
  imports: [
    SequelizeModule.forFeature([
      KhoHangHoa,
      DichVuVatTu,
      LichSuNhapXuat,
      DichVu,
      NhaPhanPhoi,
    ]),
  ],
  controllers: [KhoHangHoaController],
  providers: [KhoHangHoaService],
  // QUAN TRỌNG: Export service để LichHenModule có thể inject và gọi
  // hàm xuatKhoTheoDichVu() khi lịch hẹn hoàn thành
  exports: [KhoHangHoaService, SequelizeModule],
})
export class KhoVatTuModule {}
