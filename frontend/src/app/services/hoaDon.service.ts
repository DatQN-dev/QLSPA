import { apiClient } from "../lib/apiClient";
import { HoaDon } from "../types/hoaDon";

/** Khớp backend `HoaDonHangHoaItemDto` — dùng HANG_HOA_ID (kho hàng hóa). */
export type HoaDonSanPhamPayload = {
  HANG_HOA_ID: number;
  SO_LUONG: number;
};

/**
 * Khớp `CreateHoaDonDto` — backend tự tính TIEN_SAN_PHAM, TONG_TIEN, THANH_TIEN
 * từ chi tiết hàng và khuyến mãi.
 */
export type CreateHoaDonPayload = {
  MA_HOA_DON: string;
  LICH_HEN_ID: number;
  KHUYEN_MAI_ID?: number | null;

  TIEN_DICH_VU?: number;
  /** Giảm giá nhập thêm (VNĐ); giảm từ khuyến mãi backend tính theo KHUYEN_MAI_ID */
  GIAM_GIA?: number;
  TIEN_COC?: number;

  PHUONG_THUC_THANH_TOAN?: string | null;
  TRANG_THAI_THANH_TOAN?: string | null;
  NGAY_THANH_TOAN?: string | Date | null;

  GHI_CHU?: string | null;

  DANH_SACH_SAN_PHAM: HoaDonSanPhamPayload[];
};

export type UpdateHoaDonPayload = Omit<
  Partial<CreateHoaDonPayload>,
  "MA_HOA_DON"
>;

export const layDanhSachHoaDon = async (page = 1, limit = 5, search = "") => {
  const res = await apiClient.get("/hoa-don", {
    params: { page, limit, search },
  });
  return res.data;
};

export async function taoHoaDon(payload: CreateHoaDonPayload) {
  const res = await apiClient.post<HoaDon>("/hoa-don", payload);
  return res.data;
}

export async function capNhatHoaDon(id: number, payload: UpdateHoaDonPayload) {
  const res = await apiClient.put(`/hoa-don/${id}`, payload);
  return res.data;
}

export async function xoaHoaDon(id: number) {
  const res = await apiClient.delete(`/hoa-don/${id}`);
  return res.data;
}
