import { apiClient } from "src/app/lib/apiClient";
import { LoaiDichVu } from "src/app/types/loaiDichVu";

export type CreateLoaiDichVuPayload = {
  /** Tuỳ chọn — backend ghi đè mã tự sinh khi tạo */
  MA_LOAI?: string;
  TEN_LOAI: string;
  MO_TA?: string | null;
};

export type UpdateLoaiDichVuPayload = Omit<
  Partial<CreateLoaiDichVuPayload>,
  "MA_LOAI"
>;

export const layDanhSachLoaiDichVu = async (
  page = 1,
  limit = 10,
  search = "",
) => {
  const res = await apiClient.get("/loai-dich-vu/paginate", {
    params: { page, limit, search },
  });
  return res.data;
};

export async function taoLoaiDichVu(payload: CreateLoaiDichVuPayload) {
  const res = await apiClient.post<LoaiDichVu>("/loai-dich-vu", payload);
  return res.data;
}

export async function capNhatLoaiDichVu(
  id: number,
  payload: UpdateLoaiDichVuPayload,
) {
  const res = await apiClient.put(`/loai-dich-vu/${id}`, payload);
  return res.data;
}

export async function xoaLoaiDichVu(id: number) {
  const res = await apiClient.delete(`/loai-dich-vu/${id}`);
  return res.data;
}
