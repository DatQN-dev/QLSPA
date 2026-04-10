import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { TaiKhoan } from 'src/models/tai_khoan.model';
import { NhanVien } from 'src/models/nhan_vien.model'; // <-- THÊM DÒNG NÀY

@Injectable()
export class TaiKhoanService {
  constructor(
    @InjectModel(TaiKhoan)
    private readonly taiKhoanModel: typeof TaiKhoan,

    // BƠM THÊM MODEL NHÂN VIÊN VÀO ĐÂY ĐỂ ĐỒNG BỘ
    @InjectModel(NhanVien)
    private readonly nhanVienModel: typeof NhanVien,

    private readonly jwtService: JwtService,
  ) {}

  // 1. Tìm tài khoản theo Tên đăng nhập
  async findByUsername(username: string): Promise<TaiKhoan | null> {
    return this.taiKhoanModel.findOne({
      where: { TEN_DANG_NHAP: username },
    });
  }

  // 2. Tìm tài khoản theo Email
  async findByEmail(email: string): Promise<TaiKhoan | null> {
    return this.taiKhoanModel.findOne({
      where: { EMAIL: email },
    });
  }

  // 3. Tìm tài khoản theo ID (Loại bỏ mật khẩu để bảo mật)
  async findById(id: number): Promise<TaiKhoan | null> {
    return this.taiKhoanModel.findByPk(id, {
      attributes: { exclude: ['MAT_KHAU', 'RESET_OTP', 'OTP_EXPIRY'] },
    });
  }

  // 4. Tạo tài khoản mới (Mã hóa mật khẩu trước khi lưu)
  async createAccount(data: Partial<TaiKhoan>): Promise<TaiKhoan> {
    if (!data.MAT_KHAU) {
      throw new BadRequestException('Mật khẩu không được để trống!');
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(data.MAT_KHAU, saltRounds);

    return this.taiKhoanModel.create({
      ...data,
      MAT_KHAU: hashedPassword,
    });
  }

  // 5. Lưu mã OTP và thời gian hết hạn vào DB
  async updateOtp(id: number, otp: string, expiry: Date): Promise<void> {
    await this.taiKhoanModel.update(
      { RESET_OTP: otp, OTP_EXPIRY: expiry },
      { where: { ID: id } },
    );
  }

  // 6. Cập nhật mật khẩu mới và xóa mã OTP đã dùng
  async updatePassword(id: number, newPassword: string): Promise<void> {
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    await this.taiKhoanModel.update(
      {
        MAT_KHAU: hashedPassword,
        RESET_OTP: null,
        OTP_EXPIRY: null,
      },
      { where: { ID: id } },
    );
  }

  // 7. Kiểm tra thông tin đăng nhập
  async validateUser(tenDangNhap: string, matKhau: string): Promise<any> {
    const user = await this.taiKhoanModel.findOne({
      where: { TEN_DANG_NHAP: tenDangNhap },
    });

    if (!user) return null;

    const isMatch = await bcrypt.compare(matKhau, user.MAT_KHAU);

    if (isMatch) {
      const { MAT_KHAU, ...result } = user.get({ plain: true });
      return result;
    }

    return null;
  }

  // 8. TẠO TOKEN JWT
  async signToken(user: any) {
    const payload = {
      id: user.ID,
      tenDangNhap: user.TEN_DANG_NHAP,
      VAI_TRO: user.VAI_TRO,
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async updateProfile(id: number, data: any) {
    const taiKhoan = await this.taiKhoanModel.findByPk(id);

    if (!taiKhoan) {
      throw new NotFoundException('Không tìm thấy tài khoản!');
    }

    // A. Cập nhật bảng TAI_KHOAN
    if (data.HO_TEN) taiKhoan.HO_TEN = data.HO_TEN;
    if (data.EMAIL) taiKhoan.EMAIL = data.EMAIL;
    if (data.SO_DIEN_THOAI) taiKhoan.SO_DIEN_THOAI = data.SO_DIEN_THOAI;
    if (data.HINH_ANH !== undefined) taiKhoan.HINH_ANH = data.HINH_ANH;

    await taiKhoan.save();

    // B. Tự động đồng bộ các thay đổi sang bảng NHAN_VIEN
    const syncData: any = {};
    if (data.HO_TEN) syncData.HO_TEN = data.HO_TEN;
    if (data.EMAIL) syncData.EMAIL = data.EMAIL;
    if (data.SO_DIEN_THOAI) syncData.SO_DIEN_THOAI = data.SO_DIEN_THOAI;
    if (data.HINH_ANH !== undefined) syncData.HINH_ANH = data.HINH_ANH;

    // Nếu có trường dữ liệu nào bị thay đổi thì update vào bảng NHAN_VIEN
    if (Object.keys(syncData).length > 0) {
      await this.nhanVienModel.update(syncData, {
        where: { ID_TAI_KHOAN: id }, // Tìm đúng hồ sơ nhân viên qua ID_TAI_KHOAN
      });
    }

    // Trả về dữ liệu sạch (không có mật khẩu)
    const { MAT_KHAU, ...cleanData } = taiKhoan.get({ plain: true });
    return cleanData;
  }
}
