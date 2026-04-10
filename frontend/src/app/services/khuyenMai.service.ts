import { apiClient } from "../lib/apiClient";
import { KhuyenMai } from "../types/khuyenMai";

export type CreateKhuyenMaiPayload = {
  MA_KHUYEN_MAI: string;
  TEN_KHUYEN_MAI: string;
  LOAI_GIAM_GIA?: "PHAN_TRAM";
  GIA_TRI_GIAM: number;

  // --- BỔ SUNG 2 TRƯỜNG CHO KHÁCH HÀNG THÂN THIẾT ---
  LOAI_DOI_TUONG?: "ALL" | "LOYAL";
  SO_LAN_TOI_THIEU?: number;
  // --------------------------------------------------

  NGAY_BAT_DAU: string | Date;
  NGAY_KET_THUC: string | Date;
  TRANG_THAI?: boolean;
  MO_TA?: string | null;
};

export type UpdateKhuyenMaiPayload = Omit<
  Partial<CreateKhuyenMaiPayload>,
  "MA_KHUYEN_MAI"
>;

export const layDanhSachKhuyenMai = async (
  page = 1,
  limit = 5,
  search = "",
) => {
  const res = await apiClient.get("/khuyen-mai/paginate", {
    params: { page, limit, search },
  });
  return res.data;
};

export const layKhuyenMaiHopLe = async (khachHangId: number | string) => {
  const res = await apiClient.get(`/khuyen-mai/valid/${khachHangId}`);
  return res.data;
};
// ---------------------------------------------------------

export async function taoKhuyenMai(payload: CreateKhuyenMaiPayload) {
  const res = await apiClient.post<KhuyenMai>("/khuyen-mai", payload);
  return res.data;
}

export async function capNhatKhuyenMai(
  id: number,
  payload: UpdateKhuyenMaiPayload,
) {
  const res = await apiClient.put(`/khuyen-mai/${id}`, payload);
  return res.data;
}

export async function xoaKhuyenMai(id: number) {
  const res = await apiClient.delete(`/khuyen-mai/${id}`);
  return res.data;
}
