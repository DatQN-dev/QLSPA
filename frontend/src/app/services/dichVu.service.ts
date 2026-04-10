import { apiClient } from "../lib/apiClient";
import type { DichVu } from "../types/dichVu";

type DanhSachDichVuResponse = {
  data: DichVu[];
  meta?: {
    totalItems?: number;
    totalPages?: number;
    currentPage?: number;
    page?: number;
    total?: number;
    count?: number;
    lastPage?: number;
  };
};

export async function layDanhSachDichVu(
  page = 1,
  limit = 5,
  search = "",
  loai_id?: number | string,
): Promise<DanhSachDichVuResponse> {
  const res = await apiClient.get<DanhSachDichVuResponse>("/dich-vu/paginate", {
    params: { page, limit, search, loai_id },
  });
  return res.data;
}

export async function taoDichVu(payload: FormData): Promise<DichVu> {
  const res = await apiClient.post<DichVu>("/dich-vu", payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return res.data;
}

export async function capNhatDichVu(
  id: number,
  payload: FormData,
): Promise<DichVu> {
  const res = await apiClient.put<DichVu>(`/dich-vu/${id}`, payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return res.data;
}

export async function xoaDichVu(id: number) {
  const res = await apiClient.delete(`/dich-vu/${id}`);
  return res.data;
}
