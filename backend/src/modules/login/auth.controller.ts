import {
  Body,
  Controller,
  Post,
  BadRequestException,
  NotFoundException,
  Get,
  Query,
  UseGuards,
  Req,
  ForbiddenException,
} from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { TaiKhoanService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard'; // Đảm bảo file này nằm cùng thư mục
import { RolesGuard } from '../../common/guards/roles.guard'; // Sửa lại đường dẫn nếu cần
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly taiKhoanService: TaiKhoanService) {}

  // =========================================================================
  // 1. ĐĂNG NHẬP VÀ ĐĂNG KÝ
  // =========================================================================

  @Post('login')
  async login(@Body() body: any) {
    const { tenDangNhap, matKhau } = body;

    const user = await this.taiKhoanService.validateUser(tenDangNhap, matKhau);
    if (!user) {
      throw new BadRequestException(
        'Tên đăng nhập hoặc mật khẩu không chính xác!',
      );
    }

    const tokenData = await this.taiKhoanService.signToken(user);

    // PHÂN LUỒNG 4 VAI TRÒ: Khách hàng ra web public, Nhân sự vào Dashboard
    const nhomNhanSu = ['super_admin', 'admin', 'staff'];
    const redirectUrl = nhomNhanSu.includes(user.VAI_TRO) ? '/admin' : '/#hero';

    return {
      message: 'Đăng nhập thành công',
      data: {
        user: {
          ID: user.ID,
          TEN_DANG_NHAP: user.TEN_DANG_NHAP,
          VAI_TRO: user.VAI_TRO,
          EMAIL: user.EMAIL,
          HO_TEN: user.HO_TEN,
          SO_DIEN_THOAI: user.SO_DIEN_THOAI,
          HINH_ANH: user.HINH_ANH,
        },
        redirect: redirectUrl,
        token: tokenData.access_token,
      },
    };
  }

  // Khách hàng tự đăng ký trên web (MẶC ĐỊNH LÀ USER)
  @Post('register')
  async register(@Body() body: any) {
    const { tenDangNhap, matKhau, email } = body;

    const existingUser = await this.taiKhoanService.findByUsername(tenDangNhap);
    if (existingUser)
      throw new BadRequestException('Tên đăng nhập đã tồn tại!');

    const existingEmail = await this.taiKhoanService.findByEmail(email);
    if (existingEmail) throw new BadRequestException('Email đã tồn tại!');

    // ÉP CỨNG QUYỀN 'user' CHO KHÁCH HÀNG TỰ ĐĂNG KÝ (Bảo mật)
    const newUser = await this.taiKhoanService.createAccount({
      TEN_DANG_NHAP: tenDangNhap,
      MAT_KHAU: matKhau,
      EMAIL: email,
      VAI_TRO: 'user',
    });

    return {
      message: 'Đăng ký tài khoản khách hàng thành công!',
      redirectUrl: '/#hero',
      user: { ID: newUser.ID, TEN_DANG_NHAP: newUser.TEN_DANG_NHAP },
    };
  }

  // =========================================================================
  // 2. TẠO TÀI KHOẢN NHÂN VIÊN (CHỈ DÀNH CHO ADMIN & SUPER_ADMIN)
  // =========================================================================

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  @Post('them-nhan-vien')
  async themNhanVien(@Body() body: any, @Req() req: any) {
    const nguoiThucHien = req.user; // Lấy thông tin từ Token
    const { tenDangNhap, matKhau, email, vaiTro } = body;

    // Mặc định tạo nhân viên làm việc nếu không truyền lên
    const vaiTroMuonTao = vaiTro || 'staff';

    // CHỐT CHẶN: Nếu là admin (Quản lý) thì không được tạo admin hoặc super_admin
    if (nguoiThucHien.VAI_TRO === 'admin') {
      if (vaiTroMuonTao !== 'staff') {
        throw new ForbiddenException(
          'Tài khoản Quản lý chỉ được phép tạo tài khoản cho Nhân viên làm việc (staff)!',
        );
      }
    }

    const existingUser = await this.taiKhoanService.findByUsername(tenDangNhap);
    if (existingUser)
      throw new BadRequestException('Tên đăng nhập đã tồn tại!');

    const existingEmail = await this.taiKhoanService.findByEmail(email);
    if (existingEmail) throw new BadRequestException('Email đã tồn tại!');

    const newUser = await this.taiKhoanService.createAccount({
      TEN_DANG_NHAP: tenDangNhap,
      MAT_KHAU: matKhau,
      EMAIL: email,
      VAI_TRO: vaiTroMuonTao,
    });

    return {
      message: 'Thêm nhân viên mới thành công!',
      data: {
        ID: newUser.ID,
        TEN_DANG_NHAP: newUser.TEN_DANG_NHAP,
        VAI_TRO: newUser.VAI_TRO,
      },
    };
  }

  // =========================================================================
  // 3. QUÊN & ĐỔI MẬT KHẨU BẰNG OTP
  // =========================================================================

  @Post('forgot-password')
  async forgotPassword(@Body('email') email: string) {
    const taiKhoan = await this.taiKhoanService.findByEmail(email);
    if (!taiKhoan)
      throw new NotFoundException('Email không chính xác hoặc không tồn tại!');

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date();
    expiry.setMinutes(expiry.getMinutes() + 10);

    await this.taiKhoanService.updateOtp(taiKhoan.ID, otp, expiry);
    await this.sendEmail(email, otp);

    return { message: 'Mã OTP đã được gửi tới email của bạn' };
  }

  @Post('reset-password')
  async resetPassword(@Body() body: any) {
    const { email, otp, matKhauMoi } = body;
    const taiKhoan = await this.taiKhoanService.findByEmail(email);

    if (!taiKhoan || taiKhoan.RESET_OTP !== otp)
      throw new BadRequestException('Mã OTP không hợp lệ!');
    if (new Date() > taiKhoan.OTP_EXPIRY)
      throw new BadRequestException('Mã OTP đã hết hạn!');

    await this.taiKhoanService.updatePassword(taiKhoan.ID, matKhauMoi);
    return { message: 'Đổi mật khẩu thành công!' };
  }

  @Post('verify-otp')
  async verifyOtp(@Body() body: any) {
    const { email, otp } = body;
    const taiKhoan = await this.taiKhoanService.findByEmail(email);

    if (!taiKhoan || taiKhoan.RESET_OTP !== otp)
      throw new BadRequestException('Mã OTP không hợp lệ hoặc đã sai!');
    if (new Date() > taiKhoan.OTP_EXPIRY)
      throw new BadRequestException('Mã OTP đã hết hạn!');

    return { message: 'Mã OTP chính xác!' };
  }

  private async sendEmail(email: string, otp: string) {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER || 'ntdat121164@gmail.com',
        pass: process.env.EMAIL_PASS || 'gwuakjmflrufchvb',
      },
    });

    await transporter.sendMail({
      from: '"Hệ thống Spa" <email-cua-ban@gmail.com>',
      to: email,
      subject: 'Mã xác nhận khôi phục mật khẩu',
      text: `Mã OTP của bạn là: ${otp}`,
      html: `<b>Mã OTP của bạn là: <span style="color:red; font-size: 18px;">${otp}</span></b> <br/> <i>Mã này có hiệu lực trong 10 phút.</i>`,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async getProfile(@Req() req: any, @Query('id') queryId: string) {
    // Ưu tiên lấy ID từ Token, nếu frontend chưa kịp sửa thì dùng tạm queryId
    const userId = req.user?.id || queryId;
    if (!userId)
      throw new BadRequestException('Không tìm thấy thông tin định danh');

    const user = await this.taiKhoanService.findById(Number(userId));
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');

    return { data: user };
  }

  @UseGuards(JwtAuthGuard)
  @Post('update-profile')
  async updateProfile(@Body() body: any, @Req() req: any) {
    const userId = req.user?.id || body.id;
    if (!userId) throw new BadRequestException('Thiếu ID tài khoản');

    const { hoTen, email, soDienThoai, hinhAnh } = body;

    const updatedUser = await this.taiKhoanService.updateProfile(userId, {
      HO_TEN: hoTen,
      EMAIL: email,
      SO_DIEN_THOAI: soDienThoai,
      HINH_ANH: hinhAnh,
    });

    return {
      message: 'Cập nhật thông tin thành công!',
      data: {
        user: {
          ID: updatedUser.ID,
          TEN_DANG_NHAP: updatedUser.TEN_DANG_NHAP,
          VAI_TRO: updatedUser.VAI_TRO,
          EMAIL: updatedUser.EMAIL,
          HO_TEN: updatedUser.HO_TEN,
          SO_DIEN_THOAI: updatedUser.SO_DIEN_THOAI,
          HINH_ANH: updatedUser.HINH_ANH,
        },
      },
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('upload-avatar')
  async uploadAvatar(@Body() body: any, @Req() req: any) {
    const userId = req.user?.id || body.id;
    if (!userId) throw new BadRequestException('Thiếu ID tài khoản');

    await this.taiKhoanService.updateProfile(userId, {
      HINH_ANH: body.hinhAnh,
    });
    return { message: 'Cập nhật ảnh thành công' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  async changePasswordProfile(@Body() body: any, @Req() req: any) {
    const userId = req.user?.id || body.id;
    if (!userId) throw new BadRequestException('Thiếu ID tài khoản');

    const { oldPassword, newPassword } = body;
    const user = await this.taiKhoanService.findById(Number(userId));
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');

    const isMatch = await this.taiKhoanService.validateUser(
      user.TEN_DANG_NHAP,
      oldPassword,
    );
    if (!isMatch)
      throw new BadRequestException('Mật khẩu hiện tại không chính xác!');

    await this.taiKhoanService.updatePassword(user.ID, newPassword);
    return { message: 'Đổi mật khẩu thành công!' };
  }
}
