import { Controller, Get, Query } from '@nestjs/common';

import { DashboardService } from './dashboard.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { DashboardOverviewResponse } from './interfaces/dashboard-overview.interface';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  async getOverview(
    @Query() query: DashboardQueryDto,
  ): Promise<DashboardOverviewResponse> {
    return this.dashboardService.getOverview(query);
  }
}
