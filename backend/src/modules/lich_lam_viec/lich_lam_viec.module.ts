import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { LichLamViecController } from './lich_lam_viec.controller';
import { LichLamViecService } from './lich_lam_viec.service';
import { LichLamViec } from 'src/models/lich_lam_viec.model';

@Module({
  imports: [SequelizeModule.forFeature([LichLamViec])],
  controllers: [LichLamViecController],
  providers: [LichLamViecService],
})
export class LichLamViecModule {}
