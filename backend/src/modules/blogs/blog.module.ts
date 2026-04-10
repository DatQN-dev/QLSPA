import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { BlogController } from './blog.controller';
import { BlogService } from './blog.service';
import { Blog } from 'src/models/blog.model';

@Module({
  imports: [SequelizeModule.forFeature([Blog])],
  controllers: [BlogController],
  providers: [BlogService],
  exports: [SequelizeModule],
})
export class BlogModule {}
