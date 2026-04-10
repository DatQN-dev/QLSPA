export interface KhuyenMai {
  ID?: number;
  MA_KHUYEN_MAI: string;
  TEN_KHUYEN_MAI: string;
  LOAI_GIAM_GIA?: "PHAN_TRAM";
  GIA_TRI_GIAM: number;

  LOAI_DOI_TUONG?: "ALL" | "LOYAL";
  SO_LAN_TOI_THIEU?: number;

  NGAY_BAT_DAU: string | Date;
  NGAY_KET_THUC: string | Date;
  TRANG_THAI: boolean;
  MO_TA?: string | null;
}
