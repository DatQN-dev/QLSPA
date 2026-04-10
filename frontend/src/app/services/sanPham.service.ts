import { apiClient } from "../lib/apiClient";
import { SanPham } from "../types/sanPham";

type DanhSachSanPhamResponse = {
  data: SanPham[];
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

export async function layDanhSachSanPham(
  page = 1,
  limit = 5,
  search = "",
): Promise<DanhSachSanPhamResponse> {
  const res = await apiClient.get<DanhSachSanPhamResponse>("/san-pham", {
    params: { page, limit, search },
  });
  return res.data;
}

export async function taoSanPham(payload: FormData): Promise<SanPham> {
  const res = await apiClient.post<SanPham>("/san-pham", payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return res.data;
}

export async function capNhatSanPham(
  id: number,
  payload: FormData,
): Promise<SanPham> {
  const res = await apiClient.put<SanPham>(`/san-pham/${id}`, payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return res.data;
}

export async function xoaSanPham(id: number): Promise<void> {
  await apiClient.delete(`/san-pham/${id}`);
}
