import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export async function layDanhSachNhatKy(
  page = 1,
  limit = 10,
  isGetAll = false,
) {
  const token = localStorage.getItem("token");
  const response = await axios.get(`${API_URL}/nhat-ky`, {
    params: {
      page,
      limit,
      all: isGetAll ? "true" : undefined,
    },
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
}
