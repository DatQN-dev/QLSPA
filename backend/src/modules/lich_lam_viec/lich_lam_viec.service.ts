import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { LichLamViec } from 'src/models/lich_lam_viec.model';
import { NhanVien } from 'src/models/nhan_vien.model';

@Injectable()
export class LichLamViecService {
  constructor(
    @InjectModel(LichLamViec)
    private readonly lichLamViecModel: typeof LichLamViec,
  ) {}

  async layDanhSachLich(userHienTai: any) {
    // 1. Chuẩn hóa tên vai trò về chữ thường để dễ so sánh
    const role = String(
      userHienTai.VAI_TRO || userHienTai.role || '',
    ).toLowerCase();

    // 2. Khởi tạo điều kiện tìm kiếm rỗng (mặc định lấy tất cả cho Admin)
    let condition = {};

    // 3. NẾU LÀ NHÂN VIÊN: Ép điều kiện chỉ lấy lịch của chính họ
    if (role === 'staff') {
      // Lưu ý: Giả sử ID trong token là ID của Nhân viên.
      // Nếu ID trong token là ID_TAI_KHOAN, bạn cần chỉnh lại mapping cho đúng thiết kế DB của bạn.
      condition = { ID_NHAN_VIEN: userHienTai.ID };
    }

    // 4. Truy vấn Database
    const danhSach = await this.lichLamViecModel.findAll({
      where: condition,
      include: [
        {
          model: NhanVien,
          attributes: ['ID', 'HO_TEN', 'MA_NHAN_VIEN'], // Gắn kèm tên để hiển thị lên Frontend
        },
      ],
      order: [
        ['NGAY', 'ASC'],
        ['GIO_BAT_DAU', 'ASC'],
      ], // Sắp xếp theo ngày giờ cho chuẩn xác
    });

    return danhSach;
  }
}
