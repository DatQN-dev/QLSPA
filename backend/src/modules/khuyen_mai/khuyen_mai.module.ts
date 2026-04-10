import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { KhuyenMaiController } from './khuyen_mai.controller';
import { KhuyenMaiService } from './khuyen_mai.service';
import { KhuyenMai } from 'src/models/khuyen_mai.model';
import { LichHen } from 'src/models/lich_hen.model';

@Module({
  controllers: [KhuyenMaiController],
  providers: [KhuyenMaiService],
  imports: [SequelizeModule.forFeature([KhuyenMai, LichHen])],
})
export class KhuyenMaiModule {}
