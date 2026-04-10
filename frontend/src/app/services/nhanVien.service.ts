import { apiClient } from "../lib/apiClient";
import { NhanVien } from "../types/nhanVien";

export type CreateNhanVienPayload = {
  // Đã xóa MA_NHAN_VIEN vì backend tự động sinh
  HO_TEN: string;
  SO_DIEN_THOAI?: string | null;
  EMAIL?: string | null;
  HINH_ANH?: string | null;
  GIOI_TINH?: boolean | null;
  DANG_HOAT_DONG?: boolean;
  VAI_TRO?: string | null; // Thêm trường VAI_TRO để phân quyền
};

// Không cần Omit MA_NHAN_VIEN nữa vì ở trên đã xóa
export type UpdateNhanVienPayload = Partial<CreateNhanVienPayload>;

// Thêm tham số role để hỗ trợ lọc danh sách theo vai trò
export const layDanhSachNhanVien = async (
  page = 1,
  limit = 5,
  search = "",
  role = "",
) => {
  try {
    const res = await apiClient.get("/nhan-vien/paginate", {
      params: { page, limit, search, role },
    });
    return res.data;
  } catch (error: any) {
    if (error.response && (error.response.status === 403 || error.response.status === 401)) {
      console.warn("Bị chặn: Không có quyền xem danh sách nhân viên");
      
      return {
        data: [],
        meta: {
          totalItems: 0,
          itemCount: 0,
          itemsPerPage: limit,
          totalPages: 1,
          currentPage: page,
        }
      };
    }
    
    throw error;
  }
};

export async function taoNhanVien(payload: FormData | CreateNhanVienPayload) {
  const res = await apiClient.post<NhanVien>("/nhan-vien", payload);
  return res.data;
}

export async function capNhatNhanVien(
  id: number,
  payload: FormData | UpdateNhanVienPayload,
) {
  const res = await apiClient.put(`/nhan-vien/${id}`, payload);
  return res.data;
}

export async function xoaNhanVien(id: number) {
  const res = await apiClient.delete(`/nhan-vien/${id}`);
  return res.data;
}