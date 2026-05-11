/** Khớp backend `LoaiHangHoa` — kho_hang_hoa.model.ts */
export const LoaiHangHoa = {
  BAN_LE: 1,
  TIEU_HAO: 2,
  CA_HAI: 3,
} as const;

export type LoaiHangHoaType = (typeof LoaiHangHoa)[keyof typeof LoaiHangHoa];

export interface KhoHangHoa {
  ID?: number;
  MA_HANG: string;
  TEN_HANG: string;
  LOAI_HANG: LoaiHangHoaType;
  DON_VI_TINH: string;
  SO_LUONG_TON: number;
  MUC_TOI_THIEU: number;
  GIA_NHAP?: number | string | null;
  GIA_BAN?: number | string | null;
  HINH_ANH?: string | null;
  HAN_SU_DUNG?: string | null;
  DANG_HOAT_DONG: boolean;
  NHA_PHAN_PHOI_ID?: number | null;
  NHA_PHAN_PHOI?: NhaPhanPhoi;
  CREATED_AT?: string;
  UPDATED_AT?: string;
}

export interface NhaPhanPhoi {
  ID?: number;
  TEN_NHA_PHAN_PHOI: string;
  SO_DIEN_THOAI?: string | null;
  DIA_CHI?: string | null;
  GHI_CHU?: string | null;
  CREATED_AT?: string;
  UPDATED_AT?: string;
}

export interface LichSuNhapXuat {
  ID: number;
  HANG_HOA_ID: number;
  LOAI: "NHAP" | "XUAT";
  SO_LUONG: number;
  GHI_CHU?: string | null;
  NGUOI_THUC_HIEN?: string | null;
  LICH_HEN_ID?: number | null;
  NHA_PHAN_PHOI_ID?: number | null;
  CREATED_AT?: string;
  HANG_HOA?: KhoHangHoa;
  NHA_PHAN_PHOI?: NhaPhanPhoi;
}

export interface DichVuVatTu {
  ID: number;
  DICH_VU_ID: number;
  HANG_HOA_ID: number;
  SO_LUONG_SU_DUNG: number;
  DICH_VU?: {
    ID: number;
    TEN_DICH_VU: string;
  };
  HANG_HOA?: KhoHangHoa;
}

export type VatTu = KhoHangHoa;
export type SanPham = KhoHangHoa;
