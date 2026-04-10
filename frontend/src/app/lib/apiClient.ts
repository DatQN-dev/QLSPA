import axios from "axios";

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3000",
});

// Thêm Interceptor để tự động đính kèm Token vào mọi request gửi đi
apiClient.interceptors.request.use(
  (config) => {
    // Đảm bảo code chỉ chạy trên môi trường Client (trình duyệt) để tránh lỗi SSR của Next.js
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      if (token) {
        // Gắn vé (Token) vào Header Authorization
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);
