import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { SanPham } from 'src/models/san_pham.model';
import { SanPhamService } from 'src/modules/san_pham/san_pham.service';
import { SanPhamController } from 'src/modules/san_pham/san_pham.controller';

@Module({
  imports: [SequelizeModule.forFeature([SanPham])],
  controllers: [SanPhamController],
  providers: [SanPhamService],
  exports: [SanPhamService],
})
export class SanPhamModule {}
