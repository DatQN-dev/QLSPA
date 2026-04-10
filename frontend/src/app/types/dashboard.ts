export interface RevenueBlock {
  tongDoanhThu: number;
  dangCho: number;
  daHoanThanh: number;
}

export interface PaymentMethodSummary {
  tongTien: number;
  soLuot: number;
}

export interface AppointmentSummary {
  tongSoLuot: number;
  pending: number;
  confirmed: number;
}

export interface LowStockProduct {
  id: number;
  maSanPham: string;
  tenSanPham: string;
  hinhAnh: string | null;
  giaBan: number;
  soLuongTon: number;
  hanSuDung: string | null;
  dangHoatDong: boolean;
}

export interface DashboardOverviewResponse {
  selectedDate: string;
  tongDoanhThuNgayDuocChon: RevenueBlock;
  doanhThuHomNay: RevenueBlock;
  doanhThuTuanNay: RevenueBlock;
  doanhThuThangNay: RevenueBlock;
  thanhToanHomNay: {
    tienMat: PaymentMethodSummary;
    chuyenKhoan: PaymentMethodSummary;
  };
  lichHenTrongNgay: AppointmentSummary;
  sanPhamSapHetHang: LowStockProduct[];
}
