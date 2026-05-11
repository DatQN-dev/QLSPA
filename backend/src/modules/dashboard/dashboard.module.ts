import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { HoaDon } from 'src/models/hoa_don.model';
import { LichHen } from 'src/models/lich_hen.model';
import { KhoHangHoa } from 'src/models/kho_hang_hoa.model';

@Module({
  imports: [SequelizeModule.forFeature([HoaDon, LichHen, KhoHangHoa])],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}

