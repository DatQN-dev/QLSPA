import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { LienHeService } from './lien-he.service';
import { CreateLienHeDto } from './dto/create-lien-he.dto';
import { SearchLienHeDto } from './dto/search-lien-he.dto';
import { JwtAuthGuard } from '../login/jwt-auth.guard';

@Controller('lien-he')
export class LienHeController {
  constructor(private readonly lienHeService: LienHeService) {}

  @Post()
  async create(@Body() body: CreateLienHeDto) {
    return this.lienHeService.create(body);
  }

  @Get()
  async findAll(@Query() query: SearchLienHeDto) {
    return this.lienHeService.paginate(query);
  }

  @Get('unread-count')
  async unreadCount() {
    return this.lienHeService.unreadCount();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.lienHeService.findOne(id);
  }

  @Patch(':id/read')
  async markAsRead(@Param('id', ParseIntPipe) id: number) {
    return this.lienHeService.markAsRead(id);
  }
}
