import {
  Injectable,
  Logger,
  OnModuleInit,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { SpaSetting } from 'src/models/spa_setting.model';

// ── Dữ liệu mẫu (Seed Data) ────────────────────────────────────────
const SEED_DATA = {
  TEN_SPA: 'SpaNew Beauty & Wellness',
  DIA_CHI: '123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh',
  GIO_MO_CUA: '08:00',
  GIO_DONG_CUA: '21:00',
  HOTLINE: '0901234567',
  CHINH_SACH_HUY_LICH: `Chính sách hủy lịch hẹn của SpaNew:

1. Hủy trước 24 giờ: Miễn phí hoàn toàn, không mất phí.
2. Hủy trong vòng 12-24 giờ: Phí hủy 20% giá trị dịch vụ.
3. Hủy trong vòng dưới 12 giờ: Phí hủy 50% giá trị dịch vụ.
4. Không đến (No-show): Mất 100% giá trị dịch vụ đã đặt.

Lưu ý:
- Khách hàng có thể dời lịch miễn phí 1 lần nếu thông báo trước 12 giờ.
- Các trường hợp bất khả kháng sẽ được xem xét riêng.
- Liên hệ Hotline để được hỗ trợ hủy/dời lịch.`,
};

type UpdateSettingsData = Partial<{
  TEN_SPA: string;
  DIA_CHI: string;
  GIO_MO_CUA: string;
  GIO_DONG_CUA: string;
  HOTLINE: string;
  CHINH_SACH_HUY_LICH: string | null;
}>;

@Injectable()
export class ThietLapService implements OnModuleInit {
  private readonly logger = new Logger(ThietLapService.name);

  constructor(
    @InjectModel(SpaSetting)
    private readonly spaSettingModel: typeof SpaSetting,
  ) {}

  /**
   * Khi module khởi tạo → kiểm tra và seed dữ liệu mẫu nếu chưa có
   */
  async onModuleInit() {
    try {
      const existing = await this.spaSettingModel.findByPk(1);

      if (!existing) {
        await this.spaSettingModel.create(SEED_DATA as any);
        this.logger.log('✅ Seed dữ liệu Thiết lập Spa thành công');
      } else {
        this.logger.log('ℹ️  Dữ liệu Thiết lập Spa đã tồn tại, bỏ qua seed');
      }
    } catch (error) {
      this.logger.error('❌ Lỗi khi seed dữ liệu Thiết lập Spa:', error);
    }
  }

  /**
   * Lấy toàn bộ cài đặt Spa (record ID = 1)
   * Nếu chưa có thì tự động tạo record mặc định
   */
  async getSettings(): Promise<SpaSetting> {
    try {
      let setting = await this.spaSettingModel.findByPk(1);

      if (!setting) {
        this.logger.warn('Không tìm thấy cài đặt, đang tạo mặc định...');
        setting = await this.spaSettingModel.create(SEED_DATA as any);
      }

      return setting;
    } catch (error) {
      this.logger.error('Lỗi khi lấy cài đặt Spa:', error);
      throw new InternalServerErrorException('Không thể tải cài đặt Spa');
    }
  }

  /**
   * Cập nhật cài đặt Spa (chỉ cập nhật record ID = 1)
   */
  async updateSettings(data: UpdateSettingsData): Promise<SpaSetting> {
    try {
      let setting = await this.spaSettingModel.findByPk(1);

      if (!setting) {
        // Nếu chưa tồn tại → tạo mới với dữ liệu đầu vào
        setting = await this.spaSettingModel.create({
          ...SEED_DATA,
          ...data,
        } as any);
        this.logger.log('Đã tạo mới cài đặt Spa');
      } else {
        await setting.update(data);
        this.logger.log('Đã cập nhật cài đặt Spa thành công');
      }

      return setting;
    } catch (error) {
      this.logger.error('Lỗi khi cập nhật cài đặt Spa:', error);
      throw new InternalServerErrorException('Không thể cập nhật cài đặt Spa');
    }
  }
}
