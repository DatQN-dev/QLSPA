import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ConsultCallService } from './consult-call.service';
import {
  AcceptConsultCallDto,
  CancelConsultCallDto,
  CreateConsultCallDto,
  EndConsultCallDto,
  RejectConsultCallDto,
} from './dto/consult-call.dto';
import { JwtAuthGuard } from '../login/jwt-auth.guard'; // Đảm bảo import Guard

@Controller()
export class ConsultCallController {
  constructor(private readonly consultCallService: ConsultCallService) {}

  @Post('consult-calls')
  async createRequest(@Body() body: CreateConsultCallDto) {
    return await this.consultCallService.createRequest(body);
  }

  @Get('consult-calls/:id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    return await this.consultCallService.getById(id);
  }

  @Post('consult-calls/:id/cancel')
  async cancelRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: CancelConsultCallDto,
  ) {
    return await this.consultCallService.cancelRequest(id, body);
  }

  @UseGuards(JwtAuthGuard)
  @Get('admin/consult-calls')
  async paginateForAdmin(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return await this.consultCallService.paginateForAdmin(
      { status, search },
      { page: Number(page), limit: Number(limit) },
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post('admin/consult-calls/:id/accept')
  async acceptRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AcceptConsultCallDto,
    @Req() req: any,
  ) {
    // SỬA Ở ĐÂY: Quét nhiều key phổ biến chứa ID trong JWT payload
    const adminId = Number(req?.user?.ID || req?.user?.id || req?.user?.userId || req?.user?.sub);
    return await this.consultCallService.acceptRequest(id, adminId, body);
  }

  @UseGuards(JwtAuthGuard)
  @Post('admin/consult-calls/:id/reject')
  async rejectRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: RejectConsultCallDto,
    @Req() req: any,
  ) {
    // SỬA Ở ĐÂY
    const adminId = Number(req?.user?.ID || req?.user?.id || req?.user?.userId || req?.user?.sub);
    return await this.consultCallService.rejectRequest(id, adminId, body);
  }

  @UseGuards(JwtAuthGuard)
  @Post('admin/consult-calls/:id/end')
  async endCall(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: EndConsultCallDto,
    @Req() req: any,
  ) {
    // SỬA Ở ĐÂY
    const adminId = Number(req?.user?.ID || req?.user?.id || req?.user?.userId || req?.user?.sub);
    return await this.consultCallService.endCall(id, adminId, body);
  }
}