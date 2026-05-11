import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions, col, fn, literal, where } from 'sequelize';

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
import { KhoHangHoa } from 'src/models/kho_hang_hoa.model';

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(HoaDon)
    private readonly hoaDonModel: typeof HoaDon,

    @InjectModel(LichHen)
    private readonly lichHenModel: typeof LichHen,

    @InjectModel(KhoHangHoa)
    private readonly hangHoaModel: typeof KhoHangHoa,
  ) {}

  /**
   * Trạng thái đã thanh toán
   */
  private readonly COMPLETED_PAYMENT_STATUSES = [
    'DA_THANH_TOAN',
    'PAID',
    'COMPLETED',
    'SUCCESS',
  ];

  /**
   * Trạng thái chưa thanh toán
   */
  private readonly PENDING_PAYMENT_STATUSES = [
    'CHUA_THANH_TOAN',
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
    // Ngày được chọn trên dashboard (string yyyy-mm-dd)
    const selectedDateStr = this.normalizeDate(query.date);

    // Ngày hôm nay
    const todayStr = this.getTodayString();

    // Tuần này (thứ 2 -> CN)
    const { weekStartStr, weekEndStr } = this.getCurrentWeekRange();

    // Tháng này
    const { monthStartStr, monthEndStr } = this.getCurrentMonthRange();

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
      this.getRevenueBlock(selectedDateStr, selectedDateStr),
      this.getRevenueBlock(todayStr, todayStr),
      this.getRevenueBlock(weekStartStr, weekEndStr),
      this.getRevenueBlock(monthStartStr, monthEndStr),
      this.getPaymentMethodSummary(todayStr, todayStr, this.CASH_METHODS),
      this.getPaymentMethodSummary(todayStr, todayStr, this.TRANSFER_METHODS),
      this.getAppointmentSummary(selectedDateStr, selectedDateStr),
      this.getLowStockProducts(lowStockThreshold, lowStockLimit),
    ]);

    return {
      selectedDate: selectedDateStr,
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

  // =============================================
  // REVENUE BLOCK: Tổng, Đang chờ, Đã hoàn thành
  // =============================================

  private async getRevenueBlock(
    fromDate: string,
    toDate: string,
  ): Promise<RevenueBlock> {
    const [dangCho, daHoanThanh] = await Promise.all([
      // Hóa đơn đang chờ -> Tìm theo CREATED_AT
      this.sumRevenue(
        fromDate,
        toDate,
        [
          this.matchValuesIgnoreCase(
            'TRANG_THAI_THANH_TOAN',
            this.PENDING_PAYMENT_STATUSES,
          ),
        ],
        'CREATED_AT',
      ),
      // Hóa đơn hoàn thành -> Tìm theo NGAY_THANH_TOAN
      this.sumRevenue(
        fromDate,
        toDate,
        [
          this.matchValuesIgnoreCase(
            'TRANG_THAI_THANH_TOAN',
            this.COMPLETED_PAYMENT_STATUSES,
          ),
        ],
        'NGAY_THANH_TOAN',
      ),
    ]);

    return {
      tongDoanhThu: daHoanThanh,
      dangCho,
      daHoanThanh,
    };
  }
  private async sumRevenue(
    fromDate: string,
    toDate: string,
    extraConditions: unknown[] = [],
    dateColumn: string = 'NGAY_THANH_TOAN', // Nhận thêm tham số
  ): Promise<number> {
    const result = await this.hoaDonModel.findOne({
      attributes: [
        [
          fn(
            'COALESCE',
            fn(
              'SUM',
              literal(
                'CAST("TONG_TIEN" AS DECIMAL(18,2)) - COALESCE(CAST("GIAM_GIA" AS DECIMAL(18,2)), 0)',
              ),
            ),
            0,
          ),
          'doanhThu',
        ],
      ],
      // Truyền dateColumn xuống đây
      where: this.buildHoaDonWhere(
        fromDate,
        toDate,
        extraConditions,
        dateColumn,
      ),
      raw: true,
    });

    return this.toNumber((result as any)?.doanhThu);
  }

  private async getPaymentMethodSummary(
    fromDate: string,
    toDate: string,
    methods: string[],
  ): Promise<PaymentMethodSummary> {
    const conditions = [
      this.matchValuesIgnoreCase(
        'TRANG_THAI_THANH_TOAN',
        this.COMPLETED_PAYMENT_STATUSES,
      ),
      this.matchValuesIgnoreCase('PHUONG_THUC_THANH_TOAN', methods),
    ];

    const result = await this.hoaDonModel.findOne({
      attributes: [
        [
          fn(
            'COALESCE',
            fn(
              'SUM',
              literal(
                'CAST("TONG_TIEN" AS DECIMAL(18,2)) - CAST("GIAM_GIA" AS DECIMAL(18,2))',
              ),
            ),
            0,
          ),
          'tongTien',
        ],
        [fn('COUNT', col('ID')), 'soLuot'],
      ],
      where: this.buildHoaDonWhere(fromDate, toDate, conditions),
      raw: true,
    });

    return {
      tongTien: this.toNumber((result as any)?.tongTien),
      soLuot: this.toNumber((result as any)?.soLuot),
    };
  }

  // =============================================
  // APPOINTMENT SUMMARY
  // =============================================

  private async getAppointmentSummary(
    fromDate: string,
    toDate: string,
  ): Promise<AppointmentSummary> {
    // Bao trọn ngày và ép múi giờ GMT+7
    const startOfDay = new Date(`${fromDate}T00:00:00+07:00`).toISOString();
    const endOfDay = new Date(`${toDate}T23:59:59.999+07:00`).toISOString();

    const baseWhere = {
      NGAY_HEN: {
        [Op.between]: [startOfDay, endOfDay],
      },
    };

    const [tongSoLuot, pending, confirmed] = await Promise.all([
      this.lichHenModel.count({ where: baseWhere }),
      this.lichHenModel.count({
        where: { ...baseWhere, TRANG_THAI: AppointmentStatus.PENDING },
      }),
      this.lichHenModel.count({
        where: { ...baseWhere, TRANG_THAI: AppointmentStatus.CONFIRMED },
      }),
    ]);

    return {
      tongSoLuot,
      pending,
      confirmed,
    };
  }

  // =============================================
  // LOW STOCK PRODUCTS
  // =============================================

  private async getLowStockProducts(
    threshold: number,
    limit: number,
  ): Promise<LowStockProduct[]> {
    const items = await this.hangHoaModel.findAll({
      where: {
        DANG_HOAT_DONG: true,
        SO_LUONG_TON: {
          [Op.lte]: threshold,
        },
      },
      attributes: [
        'ID',
        'MA_HANG',
        'TEN_HANG',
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
      maSanPham: item.MA_HANG,
      tenSanPham: item.TEN_HANG,
      hinhAnh: item.HINH_ANH,
      giaBan: this.toNumber(item.GIA_BAN),
      soLuongTon: item.SO_LUONG_TON,
      hanSuDung: item.HAN_SU_DUNG,
      dangHoatDong: item.DANG_HOAT_DONG,
    }));
  }

  // =============================================
  // WHERE builder cho HÓA ĐƠN
  // CREATED_AT lưu local time (không timezone)
  // → cast trực tiếp ::date để lấy ngày
  // =============================================

  private buildHoaDonWhere(
    fromDate: string,
    toDate: string,
    extraConditions: unknown[] = [],
    dateColumn: string = 'NGAY_THANH_TOAN', // Mặc định là NGAY_THANH_TOAN
  ): WhereOptions {
    const startOfDay = new Date(`${fromDate}T00:00:00+07:00`).toISOString();
    const endOfDay = new Date(`${toDate}T23:59:59.999+07:00`).toISOString();

    const dateCondition = {
      [dateColumn]: {
        // Dùng biến dateColumn ở đây
        [Op.between]: [startOfDay, endOfDay],
      },
    };

    return {
      [Op.and]: [dateCondition, ...extraConditions],
    } as WhereOptions;
  }

  // =============================================
  // HELPERS
  // =============================================

  private matchValuesIgnoreCase(fieldName: string, values: string[]) {
    return where(fn('UPPER', col(fieldName)), {
      [Op.in]: values.map((value) => value.toUpperCase()),
    });
  }

  /**
   * Chuẩn hóa ngày từ query param, trả về string yyyy-mm-dd
   */
  private normalizeDate(date?: string): string {
    if (!date) return this.getTodayString();

    // Validate format
    const parsed = new Date(`${date}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
      return this.getTodayString();
    }

    return date; // Giữ nguyên string từ frontend
  }

  /**
   * Lấy ngày hôm nay theo local time của server
   */
  private getTodayString(): string {
    const now = new Date();
    return this.dateToString(now);
  }

  /**
   * Lấy khoảng tuần hiện tại (thứ 2 -> chủ nhật)
   */
  private getCurrentWeekRange() {
    const now = new Date();
    const day = now.getDay(); // 0 = CN, 1 = T2, ...
    const diffToMonday = day === 0 ? -6 : 1 - day;

    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    return {
      weekStartStr: this.dateToString(monday),
      weekEndStr: this.dateToString(sunday),
    };
  }

  /**
   * Lấy khoảng tháng hiện tại
   */
  private getCurrentMonthRange() {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    return {
      monthStartStr: this.dateToString(firstDay),
      monthEndStr: this.dateToString(lastDay),
    };
  }

  private toNumber(value: unknown): number {
    if (value === null || value === undefined) {
      return 0;
    }

    const parsed = Number(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  private dateToString(date: Date): string {
    const yyyy = date.getFullYear();
    const mm = `${date.getMonth() + 1}`.padStart(2, '0');
    const dd = `${date.getDate()}`.padStart(2, '0');

    return `${yyyy}-${mm}-${dd}`;
  }
}
