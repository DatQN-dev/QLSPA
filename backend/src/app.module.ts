import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { DichVuModule } from './modules/dich_vu/dich_vu.module';
import { KhachHangModule } from './modules/khach_hang/khach_hang.module';
import { LichHenModule } from './modules/lich_hen/lich_hen.module';
import { NhanVienModule } from './modules/nhan_vien/nhan_vien.module';
import { LoaiDichVuModule } from './modules/loai_dich_vu/loai_dich_vu.module';
import { AuthModule } from './modules/login/auth.module';
import { SuKienModule } from './modules/events/event.module';
import { KhuyenMaiModule } from './modules/khuyen_mai/khuyen_mai.module';
import { HoaDonModule } from './modules/hoa_don/hoa_don.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { LienHeModule } from './modules/lien_he/lien-he.module';
import { BlogModule } from './modules/blogs/blog.module';
import { ConsultCallModule } from './modules/call/consult-call.module';
import { NhatKyModule } from './modules/nhat_ky/nhat_ky.module';
import { LichLamViecModule } from './modules/lich_lam_viec/lich_lam_viec.module';
import { ThietLapModule } from './modules/thiet_lap/thiet_lap.module';
import { KhoVatTuModule } from './modules/kho_vat_tu/kho_vat_tu.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    SequelizeModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        dialect: 'postgres',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USER'),
        password: configService.get<string>('DB_PASS'),
        database: configService.get<string>('DB_NAME'),
        autoLoadModels: true,
        synchronize: true, // Lưu ý: Chỉ nên để true ở development, production nên dùng migrations
        logging: configService.get<string>('DB_LOGGING') === 'true',
        pool: {
          max: 10,
          min: 0,
          acquire: 30000,
          idle: 10000,
        },
      }),
    }),

    DichVuModule,
    KhachHangModule,
    LichHenModule,
    NhanVienModule,
    LoaiDichVuModule,
    AuthModule,
    SuKienModule,
    KhuyenMaiModule,
    HoaDonModule,
    DashboardModule,
    LienHeModule,
    BlogModule,
    ConsultCallModule,
    NhatKyModule,
    LichLamViecModule,
    ThietLapModule,
    KhoVatTuModule,
  ],
})
export class AppModule {}

