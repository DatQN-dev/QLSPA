import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { ConsultCallRequest } from '../../models/consult-call-request.model';
import { ConsultCallGateway } from './consult-call.gateway';
import { ConsultCallService } from './consult-call.service';
import { ConsultCallController } from './consult-call.controller';

@Module({
  imports: [SequelizeModule.forFeature([ConsultCallRequest])],
  controllers: [ConsultCallController],
  providers: [ConsultCallService, ConsultCallGateway],
  exports: [ConsultCallService],
})
export class ConsultCallModule {}
