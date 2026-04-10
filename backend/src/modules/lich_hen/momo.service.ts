import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class MomoService {
  private readonly logger = new Logger(MomoService.name);

  // Bộ Key Test mặc định của MoMo
  private partnerCode = 'MOMOBKUN20180529';
  private accessKey = 'klm05TvNBzhg7h7j';
  private secretKey = 'at67qH6mk8w5Y1nAyMoYKMWACiEi2bsa';

  async taoLinkThanhToanMomo(
    orderId: string,
    amount: number,
    orderInfo: string,
  ) {
    // Domain của Frontend (React) - Nơi khách bị đẩy về sau khi quét mã xong
    const redirectUrl = 'http://localhost:3001/dat-lich';

    // Domain của Backend (NestJS) - Nơi MoMo sẽ âm thầm gọi để báo kết quả thanh toán
    // Lưu ý: MoMo yêu cầu IPN URL phải là public internet (ngrok), nhưng ở môi trường localhost tạm thời cứ để vậy
    const ipnUrl = 'http://localhost:3000/lich-hen/momo-webhook';

    const requestId = orderId;
    const requestType = 'captureWallet'; // Loại thanh toán quét mã QR
    const extraData = '';

    // 1. Tạo chuỗi raw signature theo chuẩn MoMo (Sắp xếp theo Alphabet A-Z)
    const rawSignature = `accessKey=${this.accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${this.partnerCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`;

    // 2. Ký chữ ký bảo mật bằng Secret Key (HMAC-SHA256)
    const signature = crypto
      .createHmac('sha256', this.secretKey)
      .update(rawSignature)
      .digest('hex');

    // 3. Đóng gói dữ liệu gửi lên MoMo
    const requestBody = {
      partnerCode: this.partnerCode,
      accessKey: this.accessKey,
      requestId,
      amount,
      orderId,
      orderInfo,
      redirectUrl,
      ipnUrl,
      extraData,
      requestType,
      signature,
      lang: 'vi',
    };

    // 4. Bắn API sang server Sandbox của MoMo
    try {
      this.logger.log(
        `Đang gửi yêu cầu tạo link thanh toán MoMo cho đơn: ${orderId}`,
      );
      const response = await fetch(
        'https://test-payment.momo.vn/v2/gateway/api/create',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        },
      );

      const result = await response.json();

      if (result.payUrl) {
        return { payUrl: result.payUrl };
      } else {
        throw new Error(result.message || 'Lỗi tạo link MoMo');
      }
    } catch (error) {
      this.logger.error('Lỗi khi gọi MoMo API:', error);
      throw error;
    }
  }
}
