import { apiClient } from "../lib/apiClient";
import { SuKien } from "../types/events";

export type CreateSuKienPayload = {
  TEN_SU_KIEN: string;
  MO_TA_NGAN?: string | null;
  NOI_DUNG?: string | null;
  ANH_SU_KIEN?: File | null;
  THOI_GIAN_BAT_DAU: string | Date;
  THOI_GIAN_KET_THUC: string | Date;
  DIA_DIEM?: string | null;
};

export type UpdateSuKienPayload = Partial<CreateSuKienPayload>;

export type DanhSachSuKienResponse = {
  data: SuKien[];
  meta: {
    totalItems: number;
    itemCount: number;
    itemsPerPage: number;
    totalPages: number;
    currentPage: number;
  };
};

export const layDanhSachSuKien = async (page = 1, limit = 10, search = "") => {
  const res = await apiClient.get<DanhSachSuKienResponse>("/su-kien/paginate", {
    params: { page, limit, search },
  });
  return res.data;
};

export async function taoSuKien(payload: CreateSuKienPayload) {
  const formData = new FormData();

  formData.append("TEN_SU_KIEN", payload.TEN_SU_KIEN);
  formData.append("THOI_GIAN_BAT_DAU", String(payload.THOI_GIAN_BAT_DAU));
  formData.append("THOI_GIAN_KET_THUC", String(payload.THOI_GIAN_KET_THUC));

  if (payload.MO_TA_NGAN !== undefined && payload.MO_TA_NGAN !== null) {
    formData.append("MO_TA_NGAN", payload.MO_TA_NGAN);
  }

  if (payload.NOI_DUNG !== undefined && payload.NOI_DUNG !== null) {
    formData.append("NOI_DUNG", payload.NOI_DUNG);
  }

  if (payload.DIA_DIEM !== undefined && payload.DIA_DIEM !== null) {
    formData.append("DIA_DIEM", payload.DIA_DIEM);
  }

  if (payload.ANH_SU_KIEN) {
    formData.append("ANH_SU_KIEN", payload.ANH_SU_KIEN);
  }

  const res = await apiClient.post<SuKien>("/su-kien", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return res.data;
}

export async function capNhatSuKien(id: number, payload: UpdateSuKienPayload) {
  const formData = new FormData();

  if (payload.TEN_SU_KIEN !== undefined) {
    formData.append("TEN_SU_KIEN", payload.TEN_SU_KIEN);
  }

  if (payload.MO_TA_NGAN !== undefined && payload.MO_TA_NGAN !== null) {
    formData.append("MO_TA_NGAN", payload.MO_TA_NGAN);
  }

  if (payload.NOI_DUNG !== undefined && payload.NOI_DUNG !== null) {
    formData.append("NOI_DUNG", payload.NOI_DUNG);
  }

  if (payload.DIA_DIEM !== undefined && payload.DIA_DIEM !== null) {
    formData.append("DIA_DIEM", payload.DIA_DIEM);
  }

  if (payload.THOI_GIAN_BAT_DAU !== undefined) {
    formData.append("THOI_GIAN_BAT_DAU", String(payload.THOI_GIAN_BAT_DAU));
  }

  if (payload.THOI_GIAN_KET_THUC !== undefined) {
    formData.append("THOI_GIAN_KET_THUC", String(payload.THOI_GIAN_KET_THUC));
  }

  if (payload.ANH_SU_KIEN) {
    formData.append("ANH_SU_KIEN", payload.ANH_SU_KIEN);
  }

  const res = await apiClient.put(`/su-kien/${id}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return res.data;
}

export async function xoaSuKien(id: number) {
  const res = await apiClient.delete(`/su-kien/${id}`);
  return res.data;
}
