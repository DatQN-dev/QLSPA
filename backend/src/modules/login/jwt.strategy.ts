import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      // Lấy Token từ Header của Request (chuẩn Bearer Token)
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false, // Từ chối nếu Token đã hết hạn

      // KHÓA BÍ MẬT NÀY PHẢI GIỐNG HỆT BÊN AUTH.MODULE.TS
      secretOrKey:
        process.env.JWT_SECRET || 'chuoi_khoa_bi_mat_spa_sieu_bao_mat_123!@#',
    });
  }

  // Hàm này tự động chạy sau khi Token được xác minh là hợp lệ
  async validate(payload: any) {
    // Dữ liệu return ở đây sẽ tự động được NestJS gán vào biến `req.user`
    // Nhờ vậy mà RolesGuard của chúng ta mới có thể đọc được req.user.VAI_TRO
    return {
      id: payload.id,
      tenDangNhap: payload.tenDangNhap,
      VAI_TRO: payload.VAI_TRO,
    };
  }
}
