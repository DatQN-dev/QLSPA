export type HoaDon = {
  ID: number;

  MA_HOA_DON: string;
  LICH_HEN_ID: number;
  KHUYEN_MAI_ID: number | null;

  TIEN_DICH_VU: number;
  TIEN_SAN_PHAM: number;
  TONG_TIEN: number;
  GIAM_GIA: number;
  THANH_TIEN: number;

  TIEN_COC: string | number;
  PHUONG_THUC_THANH_TOAN: string | null;
  TRANG_THAI_THANH_TOAN: string | null;
  NGAY_THANH_TOAN: string | null;

  GHI_CHU: string | null;

  CREATED_AT: string;
  UPDATED_AT: string;
};
