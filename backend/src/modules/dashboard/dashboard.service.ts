import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions, col, fn, where } from 'sequelize';

import { DashboardQueryDto } from './dto/dashboard-query.dto';
import {
  AppointmentSummary,
  DashboardOverviewResponse,
  LowStockProduct,
  PaymentMethodSummary,
  RevenueBlock,
} from './interfaces/dashboard-overview.interface';

import { HoaDon } from 'src/models/hoa_don.model';
import { AppointmentStatus, LichHen } from 'src/models/lich_hen.model';
import { SanPham } from 'src/models/san_pham.model';

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(HoaDon)
    private readonly hoaDonModel: typeof HoaDon,

    @InjectModel(LichHen)
    private readonly lichHenModel: typeof LichHen,

    @InjectModel(SanPham)
    private readonly sanPhamModel: typeof SanPham,
  ) {}

  /**
   * Nếu bạn muốn tính doanh thu theo ngày thanh toán thật,
   * đổi CREATED_AT -> NGAY_THANH_TOAN
   */
  private readonly REVENUE_DATE_FIELD = 'CREATED_AT';

  /**
   * Sửa lại cho đúng dữ liệu thật trong DB của bạn nếu cần
   */
  private readonly COMPLETED_PAYMENT_STATUSES = [
    'DA_THANH_TOAN',
    'PAID',
    'COMPLETED',
    'SUCCESS',
  ];

  private readonly PENDING_PAYMENT_STATUSES = [
    'CHO_THANH_TOAN',
    'PENDING',
    'UNPAID',
    'CONG_NO',
  ];

  private readonly CASH_METHODS = ['TIEN_MAT', 'CASH'];
  private readonly TRANSFER_METHODS = [
    'CHUYEN_KHOAN',
    'BANK_TRANSFER',
    'TRANSFER',
  ];

  async getOverview(
    query: DashboardQueryDto,
  ): Promise<DashboardOverviewResponse> {
    const baseDate = this.parseBaseDate(query.date);

    const selectedDayStart = this.startOfDay(baseDate);
    const selectedDayEnd = this.endOfDay(baseDate);

    const now = new Date();
    const todayStart = this.startOfDay(now);
    const todayEnd = this.endOfDay(now);

    const weekStart = this.startOfWeek(now);
    const weekEnd = this.endOfWeek(now);

    const monthStart = this.startOfMonth(now);
    const monthEnd = this.endOfMonth(now);

    const lowStockThreshold = query.lowStockThreshold ?? 10;
    const lowStockLimit = query.lowStockLimit ?? 10;

    const [
      tongDoanhThuNgayDuocChon,
      doanhThuHomNay,
      doanhThuTuanNay,
      doanhThuThangNay,
      tienMatHomNay,
      chuyenKhoanHomNay,
      lichHenTrongNgay,
      sanPhamSapHetHang,
    ] = await Promise.all([
      this.getRevenueBlock(selectedDayStart, selectedDayEnd),
      this.getRevenueBlock(todayStart, todayEnd),
      this.getRevenueBlock(weekStart, weekEnd),
      this.getRevenueBlock(monthStart, monthEnd),
      this.getPaymentMethodSummary(todayStart, todayEnd, this.CASH_METHODS),
      this.getPaymentMethodSummary(todayStart, todayEnd, this.TRANSFER_METHODS),
      this.getAppointmentSummary(selectedDayStart, selectedDayEnd),
      this.getLowStockProducts(lowStockThreshold, lowStockLimit),
    ]);

    return {
      selectedDate: this.toDateString(baseDate),
      tongDoanhThuNgayDuocChon,
      doanhThuHomNay,
      doanhThuTuanNay,
      doanhThuThangNay,
      thanhToanHomNay: {
        tienMat: tienMatHomNay,
        chuyenKhoan: chuyenKhoanHomNay,
      },
      lichHenTrongNgay,
      sanPhamSapHetHang,
    };
  }

  private async getRevenueBlock(from: Date, to: Date): Promise<RevenueBlock> {
    const [tongDoanhThu, dangCho, daHoanThanh] = await Promise.all([
      this.sumHoaDon(from, to),
      this.sumHoaDon(from, to, [
        this.matchValuesIgnoreCase(
          'TRANG_THAI_THANH_TOAN',
          this.PENDING_PAYMENT_STATUSES,
        ),
      ]),
      this.sumHoaDon(from, to, [
        this.matchValuesIgnoreCase(
          'TRANG_THAI_THANH_TOAN',
          this.COMPLETED_PAYMENT_STATUSES,
        ),
      ]),
    ]);

    return {
      tongDoanhThu,
      dangCho,
      daHoanThanh,
    };
  }

  private async getPaymentMethodSummary(
    from: Date,
    to: Date,
    methods: string[],
  ): Promise<PaymentMethodSummary> {
    const conditions = [
      this.matchValuesIgnoreCase(
        'TRANG_THAI_THANH_TOAN',
        this.COMPLETED_PAYMENT_STATUSES,
      ),
      this.matchValuesIgnoreCase('PHUONG_THUC_THANH_TOAN', methods),
    ];

    const [tongTien, soLuot] = await Promise.all([
      this.sumHoaDon(from, to, conditions),
      this.countHoaDon(from, to, conditions),
    ]);

    return {
      tongTien,
      soLuot,
    };
  }

  private async getAppointmentSummary(
    from: Date,
    to: Date,
  ): Promise<AppointmentSummary> {
    const [tongSoLuot, pending, confirmed] = await Promise.all([
      this.countLichHen(from, to),
      this.countLichHen(from, to, [{ TRANG_THAI: AppointmentStatus.PENDING }]),
      this.countLichHen(from, to, [
        { TRANG_THAI: AppointmentStatus.CONFIRMED },
      ]),
    ]);

    return {
      tongSoLuot,
      pending,
      confirmed,
    };
  }

  private async getLowStockProducts(
    threshold: number,
    limit: number,
  ): Promise<LowStockProduct[]> {
    const items = await this.sanPhamModel.findAll({
      where: {
        DANG_HOAT_DONG: true,
        SO_LUONG_TON: {
          [Op.lte]: threshold,
        },
      },
      attributes: [
        'ID',
        'MA_SAN_PHAM',
        'TEN_SAN_PHAM',
        'HINH_ANH',
        'GIA_BAN',
        'SO_LUONG_TON',
        'HAN_SU_DUNG',
        'DANG_HOAT_DONG',
      ],
      order: [
        ['SO_LUONG_TON', 'ASC'],
        ['HAN_SU_DUNG', 'ASC'],
        ['UPDATED_AT', 'DESC'],
      ],
      limit,
    });

    return items.map((item) => ({
      id: item.ID,
      maSanPham: item.MA_SAN_PHAM,
      tenSanPham: item.TEN_SAN_PHAM,
      hinhAnh: item.HINH_ANH,
      giaBan: this.toNumber(item.GIA_BAN),
      soLuongTon: item.SO_LUONG_TON,
      hanSuDung: item.HAN_SU_DUNG,
      dangHoatDong: item.DANG_HOAT_DONG,
    }));
  }

  private async sumHoaDon(
    from: Date,
    to: Date,
    extraConditions: unknown[] = [],
  ): Promise<number> {
    const total = await this.hoaDonModel.sum('THANH_TIEN', {
      where: this.buildHoaDonWhere(from, to, extraConditions),
    });

    return this.toNumber(total);
  }

  private async countHoaDon(
    from: Date,
    to: Date,
    extraConditions: unknown[] = [],
  ): Promise<number> {
    return this.hoaDonModel.count({
      where: this.buildHoaDonWhere(from, to, extraConditions),
    });
  }

  private async countLichHen(
    from: Date,
    to: Date,
    extraConditions: unknown[] = [],
  ): Promise<number> {
    return this.lichHenModel.count({
      where: this.buildLichHenWhere(from, to, extraConditions),
    });
  }

  private buildHoaDonWhere(
    from: Date,
    to: Date,
    extraConditions: unknown[] = [],
  ): WhereOptions {
    return {
      [Op.and]: [
        {
          [this.REVENUE_DATE_FIELD]: {
            [Op.between]: [from, to],
          },
        },
        ...extraConditions,
      ],
    } as WhereOptions;
  }

  private buildLichHenWhere(
    from: Date,
    to: Date,
    extraConditions: unknown[] = [],
  ): WhereOptions {
    return {
      [Op.and]: [
        {
          NGAY_HEN: {
            [Op.between]: [from, to],
          },
        },
        ...extraConditions,
      ],
    } as WhereOptions;
  }

  private matchValuesIgnoreCase(fieldName: string, values: string[]) {
    return where(fn('UPPER', col(fieldName)), {
      [Op.in]: values.map((value) => value.toUpperCase()),
    });
  }

  private parseBaseDate(date?: string): Date {
    if (!date) {
      return new Date();
    }

    const parsed = new Date(`${date}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
      return new Date();
    }

    return parsed;
  }

  private startOfDay(date: Date): Date {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  private endOfDay(date: Date): Date {
    const d = new Date(date);
    d.setHours(23, 59, 59, 999);
    return d;
  }

  /**
   * Tuần tính từ thứ 2 đến chủ nhật
   */
  private startOfWeek(date: Date): Date {
    const d = this.startOfDay(date);
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return d;
  }

  private endOfWeek(date: Date): Date {
    const d = this.startOfWeek(date);
    d.setDate(d.getDate() + 6);
    return this.endOfDay(d);
  }

  private startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
  }

  private endOfMonth(date: Date): Date {
    return new Date(
      date.getFullYear(),
      date.getMonth() + 1,
      0,
      23,
      59,
      59,
      999,
    );
  }

  private toNumber(value: unknown): number {
    if (value === null || value === undefined) {
      return 0;
    }

    const parsed = Number(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  private toDateString(date: Date): string {
    const yyyy = date.getFullYear();
    const mm = `${date.getMonth() + 1}`.padStart(2, '0');
    const dd = `${date.getDate()}`.padStart(2, '0');

    return `${yyyy}-${mm}-${dd}`;
  }
}
