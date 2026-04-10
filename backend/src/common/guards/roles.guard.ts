import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 1. Lấy danh sách quyền từ cái "nhãn dán" @Roles mà ta tạo ở file kia
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Nếu API không gắn mác @Roles nào, thì ai cũng vào được
    if (!requiredRoles) {
      return true;
    }

    // 2. Lấy thông tin user (đã được lấy ra từ Token lúc đăng nhập)
    const { user } = context.switchToHttp().getRequest();

    // Nếu không có user hoặc không có trường VAI_TRO
    if (!user || !user.VAI_TRO) {
      throw new ForbiddenException(
        'Không tìm thấy thông tin quyền hạn của tài khoản!',
      );
    }

    const hasRole = requiredRoles.includes(user.VAI_TRO);

    if (!hasRole) {
      throw new ForbiddenException(
        'Bạn không đủ thẩm quyền để thực hiện chức năng này!',
      );
    }

    return true;
  }
}
