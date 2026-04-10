"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import HeaderAdmin from "src/components/admin/HeaderAdmin";
import SidebarAdmin from "src/components/admin/SidebarAdmin";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true); // Trạng thái đang kiểm tra
  const router = useRouter();

  useEffect(() => {
    const checkAccess = () => {
      // 1. Lấy dữ liệu
      const token = localStorage.getItem("token");
      const userStr = localStorage.getItem("user");

      // 2. Nếu không có token -> Đẩy về login
      if (!token || !userStr) {
        setIsLoading(false);
        router.replace("/login");
        return;
      }

      try {
        const userObj = JSON.parse(userStr);
        // Lấy vai trò (chấp nhận cả chữ hoa/thường)
        const role = (userObj.VAI_TRO || userObj.role || "").toLowerCase();

        // 3. KIỂM TRA QUYỀN: Cho phép cả super_admin, admin và staff vào trang quản trị
        const allowedRoles = ["super_admin", "admin", "staff"];

        if (allowedRoles.includes(role)) {
          setIsAuthorized(true);
        } else {
          // Nếu là khách hàng thường (user) thì không cho vào admin
          console.warn("Truy cập bị từ chối: Quyền của bạn là", role);
          router.replace("/");
        }
      } catch (error) {
        console.error("Lỗi giải mã thông tin user:", error);
        router.replace("/login");
      } finally {
        setIsLoading(false);
      }
    };

    // Chạy kiểm tra
    checkAccess();
  }, [router]);

  // Trong khi đang check (chưa biết admin hay không) thì hiện màn hình chờ
  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="text-blue-600 font-medium italic">
            Đang kiểm tra quyền truy cập...
          </p>
        </div>
      </div>
    );
  }

  // Nếu không có quyền thì không render bất cứ thứ gì (tránh nháy giao diện)
  if (!isAuthorized) return null;

  return (
    <div className="flex min-h-screen bg-[#F5F7FA]">
      {/* Sidebar */}
      <SidebarAdmin isOpen={isSidebarOpen} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <HeaderAdmin
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        />

        {/* Nội dung chính */}
        <main className="min-w-0 flex-1 p-6 animate-in fade-in duration-700">
          {children}
        </main>
      </div>
    </div>
  );
}
