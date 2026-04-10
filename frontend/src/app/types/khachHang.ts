export interface KhachHang {
  ID?: number;
  MA_KHACH_HANG: string;
  HO_TEN: string;
  SO_DIEN_THOAI?: string;
  EMAIL?: string;
  GIOI_TINH?: boolean; // true: Nam, false: Nữ
  NGAY_SINH?: string | Date;
  DIA_CHI?: string;
  DANG_HOAT_DONG: boolean;
  GHI_CHU?: string;
}
