export interface SanPham {
  ID?: number;
  MA_SAN_PHAM: string;
  TEN_SAN_PHAM: string;
  HINH_ANH?: string | null;
  GIA_BAN?: number;
  DANG_HOAT_DONG?: boolean;
  SO_LUONG_TON?: number;
  HAN_SU_DUNG?: Date | null;
}
