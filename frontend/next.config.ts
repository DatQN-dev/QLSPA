import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "bloganchoi.com" },
      { protocol: "https", hostname: "drtrungle.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "tse1.mm.bing.net" },
      { protocol: "https", hostname: "tse2.mm.bing.net" },
      { protocol: "https", hostname: "tse3.mm.bing.net" },
      { protocol: "https", hostname: "tse4.mm.bing.net" },
      {
        protocol: "http",
        hostname: "localhost",
        port: "3000",
        pathname: "/**", // Đã sửa thành /** để cho phép mọi thư mục ảnh từ Backend
      },
    ],
  },
};

export default nextConfig;
