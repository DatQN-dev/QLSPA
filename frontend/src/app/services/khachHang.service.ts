import { apiClient } from "../lib/apiClient";
import { KhachHang } from "../types/khachHang";

export type CreateKhachHangPayload = {
  /** Tuỳ chọn — backend tự sinh mã nếu bỏ trống */
  MA_KHACH_HANG?: string;
  HO_TEN: string;
  SO_DIEN_THOAI?: string | null;
  EMAIL?: string | null;
  GIOI_TINH?: boolean | null;
  NGAY_SINH?: string | Date | null;
  DANG_HOAT_DONG?: boolean;
  GHI_CHU?: string | null;
  DIA_CHI?: string | null;
};

export type UpdateKhachHangPayload = Omit<
  Partial<CreateKhachHangPayload>,
  "MA_KHACH_HANG"
>;

export const layDanhSachKhachHang = async (
  page = 1,
  limit = 5,
  search = "",
) => {
  const res = await apiClient.get("/khach-hang/paginate", {
    params: { page, limit, search },
  });
  return res.data;
};

export async function taoKhachHang(payload: CreateKhachHangPayload) {
  const res = await apiClient.post<KhachHang>("/khach-hang", payload);
  return res.data;
}

export async function capNhatKhachHang(
  id: number,
  payload: UpdateKhachHangPayload,
) {
  const res = await apiClient.put(`/khach-hang/${id}`, payload);
  return res.data;
}

export async function xoaKhachHang(id: number) {
  const res = await apiClient.delete(`/khach-hang/${id}`);
  return res.data;
}
