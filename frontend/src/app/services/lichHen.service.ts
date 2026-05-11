import { apiClient } from "../lib/apiClient";
import { LichHen } from "../types/lichHen";

/** Khớp backend `AppointmentStatus` — lich_hen.model.ts */
export type AppointmentStatus =
  | "PENDING"
  | "DEPOSITED"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED";

export type CreateLichHenPayload = {
  /** Tuỳ chọn — backend tự sinh mã nếu bỏ trống */
  MA_LICH_HEN?: string;
  KHACH_HANG_ID: number;
  NHAN_VIEN_ID?: number | null;
  DICH_VU_ID: number;
  NGAY_HEN: string | Date;
  GIO_BAT_DAU: string;
  GIO_KET_THUC: string;
  TRANG_THAI?: AppointmentStatus;
  GHI_CHU?: string | null;
};

export type UpdateLichHenPayload = Omit<
  Partial<CreateLichHenPayload>,
  "MA_LICH_HEN"
>;

export const layDanhSachLichHen = async (
  page = 1,
  limit = 5,
  search = "",
  TRANG_THAI = "",
) => {
  const params: {
    page: number;
    limit: number;
    search?: string;
    TRANG_THAI?: string;
  } = { page, limit };

  if (search.trim()) {
    params.search = search.trim();
  }

  if (TRANG_THAI.trim()) {
    params.TRANG_THAI = TRANG_THAI.trim();
  }

  const res = await apiClient.get("/lich-hen/paginate", {
    params,
  });

  return res.data;
};

export async function layChiTietLichHen(id: number) {
  const res = await apiClient.get<LichHen>(`/lich-hen/${id}`);
  return res.data;
}

export async function taoLichHen(payload: CreateLichHenPayload) {
  const res = await apiClient.post<LichHen>("/lich-hen", payload);
  return res.data;
}

export async function capNhatLichHen(
  id: number,
  payload: UpdateLichHenPayload,
) {
  const res = await apiClient.put(`/lich-hen/${id}`, payload);
  return res.data;
}

export async function xoaLichHen(id: number) {
  const res = await apiClient.delete(`/lich-hen/${id}`);
  return res.data;
}
