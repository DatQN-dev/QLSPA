import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { ThietLapController } from './thiet_lap.controller';
import { ThietLapService } from './thiet_lap.service';

import { SpaSetting } from 'src/models/spa_setting.model';

@Module({
  imports: [SequelizeModule.forFeature([SpaSetting])],
  controllers: [ThietLapController],
  providers: [ThietLapService],
  exports: [SequelizeModule, ThietLapService],
})
export class ThietLapModule {}
