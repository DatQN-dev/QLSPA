import { apiClient } from "../lib/apiClient";
import type { Blog } from "../types/blog";

type DanhSachBlogResponse = {
  data: Blog[];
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

export async function layDanhSachBlog(
  page = 1,
  limit = 5,
  search = "",
): Promise<DanhSachBlogResponse> {
  const res = await apiClient.get<DanhSachBlogResponse>("/blog/paginate", {
    params: { page, limit, search },
  });
  return res.data;
}

export async function taoBlog(payload: FormData): Promise<Blog> {
  const res = await apiClient.post<Blog>("/blog", payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return res.data;
}

export async function capNhatBlog(
  id: number,
  payload: FormData,
): Promise<Blog> {
  const res = await apiClient.put<Blog>(`/blog/${id}`, payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return res.data;
}

export async function xoaBlog(id: number) {
  const res = await apiClient.delete(`/blog/${id}`);
  return res.data;
}
