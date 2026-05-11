import { apiClient } from "../lib/apiClient";
import type { KhoHangHoa, LichSuNhapXuat, NhaPhanPhoi, DichVuVatTu } from "../types/khoHangHoa";

// ── Types ────────────────────────────────────────────────────────────

export type PaginatedResponse<T> = {
  data: T[];
  meta?: {
    totalItems?: number;
    totalPages?: number;
    currentPage?: number;
    itemCount?: number;
    itemsPerPage?: number;
  };
};

export type NhapKhoPayload = {
  HANG_HOA_ID: number;
  SO_LUONG: number;
  GIA_NHAP?: number;
  GHI_CHU?: string;
  NGUOI_THUC_HIEN?: string;
  NHA_PHAN_PHOI_ID?: number;
};

// ── CRUD Hàng Hóa ──────────────────────────────────────────────────────

export async function layDanhSachHangHoa(
  page = 1,
  limit = 10,
  search = "",
  loaiHang?: number | ""
): Promise<PaginatedResponse<KhoHangHoa>> {
  const params: any = { page, limit, search };
  if (loaiHang) params.loaiHang = loaiHang;
  
  const res = await apiClient.get<PaginatedResponse<KhoHangHoa>>(
    "/kho-hang-hoa/paginate",
    { params }
  );
  return res.data;
}

export async function taoHangHoa(
  data: Partial<KhoHangHoa> | FormData
): Promise<{ message: string; data: KhoHangHoa }> {
  const isFormData = data instanceof FormData;
  const res = await apiClient.post("/kho-hang-hoa", data, {
    headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined
  });
  return res.data;
}

export async function capNhatHangHoa(
  id: number,
  data: Partial<KhoHangHoa> | FormData
): Promise<{ message: string; data: KhoHangHoa }> {
  const isFormData = data instanceof FormData;
  const res = await apiClient.put(`/kho-hang-hoa/${id}`, data, {
    headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined
  });
  return res.data;
}

export async function xoaHangHoa(id: number): Promise<void> {
  await apiClient.delete(`/kho-hang-hoa/${id}`);
}

// ── Nhập kho ─────────────────────────────────────────────────────────

export async function nhapKho(payload: NhapKhoPayload) {
  const res = await apiClient.post("/kho-hang-hoa/nhap-kho", payload);
  return res.data;
}

// ── Lịch sử nhập/xuất ───────────────────────────────────────────────

export async function layLichSuNhapXuat(
  page = 1,
  limit = 20,
  loai?: "NHAP" | "XUAT"
): Promise<PaginatedResponse<LichSuNhapXuat>> {
  const res = await apiClient.get<PaginatedResponse<LichSuNhapXuat>>(
    "/kho-hang-hoa/lich-su",
    { params: { page, limit, ...(loai ? { loai } : {}) } }
  );
  return res.data;
}

// ── Cảnh báo vật tư sắp hết ─────────────────────────────────────────

export async function layCanhBaoHangHoa(): Promise<{
  data: KhoHangHoa[];
  count: number;
}> {
  const res = await apiClient.get("/kho-hang-hoa/canh-bao");
  return res.data;
}

// ── Định mức dịch vụ (Mapping DICH_VU_VAT_TU) ─────────────────────────

export async function layMappingTheoDichVu(
  dichVuId: number
): Promise<{ data: DichVuVatTu[] }> {
  const res = await apiClient.get(`/kho-hang-hoa/mapping/${dichVuId}`);
  return res.data;
}

export async function taoMapping(payload: {
  DICH_VU_ID: number;
  HANG_HOA_ID: number;
  SO_LUONG_SU_DUNG: number;
}) {
  const res = await apiClient.post("/kho-hang-hoa/mapping", payload);
  return res.data;
}

export async function xoaMapping(id: number) {
  const res = await apiClient.delete(`/kho-hang-hoa/mapping/${id}`);
  return res.data;
}

// ── Nhà phân phối ───────────────────────────────────────────────────

export async function layDanhSachNhaPhanPhoi(): Promise<{ data: NhaPhanPhoi[] }> {
  const res = await apiClient.get("/kho-hang-hoa/nha-phan-phoi");
  return res.data;
}

export async function layHangHoaTheoNpp(nppId: number): Promise<{ data: KhoHangHoa[] }> {
  const res = await apiClient.get(`/kho-hang-hoa/nha-phan-phoi/${nppId}/hang-hoa`);
  return res.data;
}

export async function taoNhaPhanPhoi(
  data: Partial<NhaPhanPhoi>
): Promise<{ message: string; data: NhaPhanPhoi }> {
  const res = await apiClient.post("/kho-hang-hoa/nha-phan-phoi", data);
  return res.data;
}

export async function capNhatNhaPhanPhoi(
  id: number,
  data: Partial<NhaPhanPhoi>
): Promise<{ message: string; data: NhaPhanPhoi }> {
  const res = await apiClient.put(`/kho-hang-hoa/nha-phan-phoi/${id}`, data);
  return res.data;
}

export async function xoaNhaPhanPhoi(id: number): Promise<void> {
  await apiClient.delete(`/kho-hang-hoa/nha-phan-phoi/${id}`);
}
