import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { KhachHang } from '../../models/khach_hang.model';
import { NhanVien } from '../../models/nhan_vien.model';
import { LichHen } from 'src/models/lich_hen.model';
import { LichHenController } from './lich_hen.controller';
import { LichHenService } from './lich_hen.service';
import { DichVu } from 'src/models/dich_vu.model';
import { VnpayService } from './vnpay.service';
import { KhoVatTuModule } from '../kho_vat_tu/kho_vat_tu.module';

@Module({
  imports: [
    SequelizeModule.forFeature([LichHen, KhachHang, NhanVien, DichVu]),
    // Import KhoVatTuModule để inject KhoVatTuService
    // → Cho phép trừ kho tự động khi lịch hẹn hoàn thành
    KhoVatTuModule,
  ],
  controllers: [LichHenController],
  providers: [LichHenService, VnpayService],
})
export class LichHenModule {}

