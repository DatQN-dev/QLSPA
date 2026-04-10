export interface HoaDonSanPhamItemDto {
  SAN_PHAM_ID: number;
  SO_LUONG: number;
}

export interface CreateHoaDonDto {
  MA_HOA_DON: string;
  LICH_HEN_ID: number;
  KHUYEN_MAI_ID?: number | null;
  TIEN_DICH_VU?: number;
  GIAM_GIA?: number;

  // --- BỔ SUNG TRƯỜNG TIỀN CỌC ---
  TIEN_COC?: number;

  PHUONG_THUC_THANH_TOAN?: string | null;
  TRANG_THAI_THANH_TOAN?: string | null;
  NGAY_THANH_TOAN?: Date | string | null;
  GHI_CHU?: string | null;
  DANH_SACH_SAN_PHAM: HoaDonSanPhamItemDto[];
}

export interface UpdateHoaDonDto {
  LICH_HEN_ID?: number;
  KHUYEN_MAI_ID?: number | null;
  TIEN_DICH_VU?: number;
  GIAM_GIA?: number;

  TIEN_COC?: number;

  PHUONG_THUC_THANH_TOAN?: string | null;
  TRANG_THAI_THANH_TOAN?: string | null;
  NGAY_THANH_TOAN?: Date | string | null;
  GHI_CHU?: string | null;
  DANH_SACH_SAN_PHAM: HoaDonSanPhamItemDto[];
}
