import { LoaiDichVu } from "./loaiDichVu";

export type DichVu = {
  ID: number;

  MA_DICH_VU: string;
  TEN_DICH_VU: string;
  MO_TA?: string | null;

  GIA_DICH_VU: number;
  THOI_LUONG_PHUT: number;

  DANG_HOAT_DONG: boolean;

  HINH_ANH_URL?: string | null;

  LOAI_DICH_VU_ID: number;
  LOAI_DICH_VU?: LoaiDichVu;

  CREATED_AT?: string | null;
  UPDATED_AT?: string | null;
  DELETED_AT?: string | null;
};
