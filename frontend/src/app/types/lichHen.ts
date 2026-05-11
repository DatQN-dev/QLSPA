import { DichVu } from "./dichVu";
import { KhachHang } from "./khachHang";
import { NhanVien } from "./nhanVien";

export enum AppointmentStatus {
  PENDING = "PENDING",
  DEPOSITED = "DEPOSITED",
  CONFIRMED = "CONFIRMED",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

export interface LichHen {
  ID?: number;
  MA_LICH_HEN: string;

  KHACH_HANG_ID: number;
  NHAN_VIEN_ID?: number | null;
  DICH_VU_ID: number;

  NGAY_HEN: string | Date;
  GIO_BAT_DAU: string;
  GIO_KET_THUC: string;

  TRANG_THAI: AppointmentStatus;

  GHI_CHU?: string | null;

  // Nếu backend include relation
  KHACH_HANG?: KhachHang;
  NHAN_VIEN?: NhanVien;
  DICH_VU?: DichVu & {
    GIA_DICH_VU?: number | string;
  };

  // Nếu backend trả timestamps
  CREATED_AT?: string | Date;
  UPDATED_AT?: string | Date;
}
