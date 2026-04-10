import { Global, Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { NhatKyHoatDong } from '../../models/nhat-ky-hoat-dong.model';
import { NhatKyService } from './nhat_ky.service';
import { NhatKyController } from './nhat_ky.controller'; // Bổ sung dòng import này
import { NhatKyInterceptor } from './nhat-ky.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Global() // Cực kỳ quan trọng để dùng chung toàn hệ thống
@Module({
  imports: [SequelizeModule.forFeature([NhatKyHoatDong])],
  controllers: [NhatKyController],
  providers: [
    NhatKyService,
    {
      provide: APP_INTERCEPTOR,
      useClass: NhatKyInterceptor,
    },
  ],
  exports: [NhatKyService],
})
export class NhatKyModule {}
