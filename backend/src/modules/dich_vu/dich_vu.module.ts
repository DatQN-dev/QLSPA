import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { DichVuController } from './dich_vu.controller';
import { DichVuService } from './dich_vu.service';

import { DichVu } from 'src/models/dich_vu.model';

@Module({
  imports: [SequelizeModule.forFeature([DichVu])],
  controllers: [DichVuController],
  providers: [DichVuService],
  exports: [SequelizeModule],
})
export class DichVuModule {}
