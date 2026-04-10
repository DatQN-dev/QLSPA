import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { SuKienService } from './event.service';
import { SuKienController } from './event.controller';
import { SuKien } from 'src/models/su_kien.model';

@Module({
  controllers: [SuKienController],
  providers: [SuKienService],
  imports: [SequelizeModule.forFeature([SuKien])],
})
export class SuKienModule {}
