import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { NhatKyService } from './nhat_ky.service';

@Injectable()
export class NhatKyInterceptor implements NestInterceptor {
  private readonly logger = new Logger(NhatKyInterceptor.name);

  constructor(private readonly nhatKyService: NhatKyService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const req = ctx.getRequest();
    const method = req.method;

    if (['GET', 'OPTIONS', 'HEAD'].includes(method)) {
      return next.handle();
    }

    const url = req.originalUrl;
    const body = req.body;

    return next.handle().pipe(
      tap({
        next: (responseData) => {
          const user = req.user;

          console.log('\n--- KÍCH HOẠT INTERCEPTOR ---');
          console.log('1. Method:', method, ' | URL:', url);
          console.log('2. User hiện tại:', user);

          if (user) {
            let hanhDong = 'UNKNOWN';
            if (method === 'POST') hanhDong = 'CREATE';
            else if (method === 'PUT' || method === 'PATCH')
              hanhDong = 'UPDATE';
            else if (method === 'DELETE') hanhDong = 'DELETE';

            const urlWithoutQuery = url.split('?')[0];
            const segments = urlWithoutQuery.split('/').filter(Boolean);

            let bangTacDong = segments[segments.length - 1];
            // Nếu đoạn cuối là 1 con số (ID), lấy đoạn áp chót
            if (!isNaN(Number(bangTacDong)) && segments.length > 1) {
              bangTacDong = segments[segments.length - 2];
            }
            bangTacDong = bangTacDong.toUpperCase().replace(/-/g, '_');

            let recordId: number | undefined = undefined;
            if (req.params && req.params.id) {
              recordId = Number(req.params.id);
            } else if (responseData && responseData.ID) {
              // Khi CREATE, ID thường nằm trong data trả về
              recordId = responseData.ID;
            }

            this.nhatKyService.ghiNhatKy({
              ID_TAI_KHOAN: user.ID || user.id,
              HANH_DONG: hanhDong,
              BANG_TAC_DONG: bangTacDong,
              RECORD_ID: recordId,
              DU_LIEU_CU: null,
              DU_LIEU_MOI: hanhDong === 'DELETE' ? null : responseData || body,
              GHI_CHU: `Hệ thống tự động ghi nhận thao tác ${method} từ URL: ${urlWithoutQuery}`,
            });
          }
        },
        error: (error) => {
          this.logger.warn(
            `Bỏ qua ghi log do API trả về lỗi: ${error.message}`,
          );
        },
      }),
    );
  }
}
