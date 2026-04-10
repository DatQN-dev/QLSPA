import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { LienHe } from 'src/models/lien_he.model';
import { LienHeController } from './lien-he.controller';
import { LienHeService } from './lien-he.service';

@Module({
  imports: [SequelizeModule.forFeature([LienHe])],
  controllers: [LienHeController],
  providers: [LienHeService],
  exports: [LienHeService],
})
export class LienHeModule {}
