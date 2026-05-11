import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import * as qs from 'qs';

@Injectable()
export class VnpayService {
  private readonly logger = new Logger(VnpayService.name);

  private vnp_TmnCode = '7ZQ1OPCN';
  private vnp_HashSecret = 'DFFUPGFR4GZGT2K4HYEQQIV3G44CL1TJ';
  private vnp_Url = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';

  // URL Frontend sẽ được redirect sau khi thanh toán
  private vnp_ReturnUrl = 'http://localhost:3001/dat-lich';

  async taoLinkThanhToanVnpay(
    orderId: string,
    amount: number,
    orderInfo: string,
  ) {
    const date = new Date();

    // Format: yyyyMMddHHmmss
    const createDate =
      date.getFullYear().toString() +
      String(date.getMonth() + 1).padStart(2, '0') +
      String(date.getDate()).padStart(2, '0') +
      String(date.getHours()).padStart(2, '0') +
      String(date.getMinutes()).padStart(2, '0') +
      String(date.getSeconds()).padStart(2, '0');

    const vnp_Params: Record<string, string | number> = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: this.vnp_TmnCode,
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',

      // 1. Gắn thêm mốc thời gian vào TxnRef để đảm bảo mã giao dịch là duy nhất
      // và khớp với logic split('_')[1] ở bên Controller IPN
      vnp_TxnRef: createDate + '_' + orderId,

      vnp_OrderInfo: orderInfo,
      vnp_OrderType: 'other',
      vnp_Amount: amount * 100,

      // 2. Return URL vẫn giữ nguyên localhost cho frontend
      vnp_ReturnUrl: this.vnp_ReturnUrl,

      vnp_IpAddr: '127.0.0.1',
      vnp_CreateDate: createDate,
    };

    // Sắp xếp tham số theo alphabet
    const sortedParams = this.sortObject(vnp_Params);
    const signData = qs.stringify(sortedParams, { encode: false });

    // Tạo chữ ký HMAC-SHA512
    const hmac = crypto.createHmac('sha512', this.vnp_HashSecret);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    // Thêm chữ ký vào params
    sortedParams['vnp_SecureHash'] = signed;

    const paymentUrl =
      this.vnp_Url + '?' + qs.stringify(sortedParams, { encode: false });

    this.logger.log(`Đã tạo link thanh toán VNPay cho đơn: ${orderId}`);

    return { payUrl: paymentUrl };
  }

  // Hàm sắp xếp object theo key alphabet
  private sortObject(obj: Record<string, any>): Record<string, any> {
    const sorted: Record<string, any> = {};
    const keys = Object.keys(obj).sort();
    for (const key of keys) {
      sorted[key] = encodeURIComponent(String(obj[key])).replace(/%20/g, '+');
    }
    return sorted;
  }
}
