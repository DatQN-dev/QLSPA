"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  Calendar,
  Briefcase,
  Tag,
  ShoppingBag,
  Receipt,
  Sparkles,
  Mail,
  Book,
  Phone,
  Settings,
  Package,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard, href: "/admin" },
  { name: "Quản lý lịch hẹn", icon: Calendar, href: "/admin/lich_hen" },
  { name: "Quản lý khách hàng", icon: Users, href: "/admin/khach-hang" },
  { name: "Quản lý dịch vụ", icon: Briefcase, href: "/admin/dich_vu" },
  { name: "Loại dịch vụ", icon: Tag, href: "/admin/loai_dich_vu" },
  {
    name: "Quản lý nhân viên",
    icon: Users,
    href: "/admin/nhan_vien",
    roles: ["super_admin"],
  },
  { name: "Quản lý sự kiện", icon: Calendar, href: "/admin/event" },
  { name: "Quản lý khuyến mãi", icon: Sparkles, href: "/admin/khuyen_mai" },
  { name: "Quản lý hóa đơn", icon: Receipt, href: "/admin/hoa_don" },
  { name: "Quản lý liên hệ", icon: Mail, href: "/admin/lien_he" },
  { name: "Quản lý Blogs", icon: Book, href: "/admin/blogs" },
  { name: "Quản lý Tư vấn", icon: Phone, href: "/admin/call" },
  { name: "Lịch làm việc", icon: Calendar, href: "/admin/lich_lam_viec" },
  { name: "Nhật Ký hoạt động", icon: Calendar, href: "/admin/nhat-ky" },
  { name: "Quản lý kho hàng", icon: Package, href: "/admin/kho_hang" },
  // {
  //   name: "Thiết lập chung",
  //   icon: Settings,
  //   href: "/admin/thiet_lap",
  //   roles: ["super_admin", "admin"],
  // },
];

type SidebarAdminProps = {
  isOpen: boolean;
};

export default function SidebarAdmin({ isOpen }: SidebarAdminProps) {
  const pathname = usePathname();

  const [adminProfile, setAdminProfile] = useState({
    HO_TEN: "Đang tải...",
    HINH_ANH: null as string | null,
    VAI_TRO: "...",
    RAW_ROLE: "",
  });

  const fetchProfile = async () => {
    try {
      const userStr =
        typeof window !== "undefined" ? localStorage.getItem("user") : null;
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null;

      if (!userStr) return;
      const userId = JSON.parse(userStr).ID;

      const res = await fetch(`${API_URL}/auth/profile?id=${userId}`, {
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (res.ok) {
        const json = await res.json();
        const data = json.data || json;
        setAdminProfile({
          HO_TEN: data.HO_TEN || data.TEN_DANG_NHAP || "Administrator",
          HINH_ANH: data.HINH_ANH || null,
          VAI_TRO:
            data.VAI_TRO === "super_admin"
              ? "Chủ Spa"
              : data.VAI_TRO === "admin"
                ? "Quản trị viên"
                : "Nhân viên",
          RAW_ROLE: data.VAI_TRO,
        });
      }
    } catch (error) {
      console.error("Lỗi đồng bộ profile Sidebar:", error);
    }
  };

  useEffect(() => {
    fetchProfile();
    const handleProfileUpdate = () => fetchProfile();
    window.addEventListener("profileUpdated", handleProfileUpdate);
    return () => {
      window.removeEventListener("profileUpdated", handleProfileUpdate);
    };
  }, []);

  const getAvatarUrl = (avatarPath: string | null) => {
    if (!avatarPath) return "https://i.pravatar.cc/150?img=12";
    if (avatarPath.startsWith("data:image")) return avatarPath;
    if (avatarPath.startsWith("blob:") || avatarPath.startsWith("http"))
      return avatarPath;
    return avatarPath.startsWith("/")
      ? `${API_URL}${avatarPath}`
      : `${API_URL}/${avatarPath}`;
  };

  const filteredMenuItems = menuItems.filter((item) => {
    if (!item.roles) return true;
    return item.roles.includes(adminProfile.RAW_ROLE);
  });

  return (
    <aside
      className={`sticky top-0 h-screen shrink-0 overflow-hidden border-r border-[#E9EEF5] bg-[#F7F9FC] text-[#1F2937] transition-all duration-300 ${isOpen ? "w-[290px] min-w-[290px]" : "w-[80px] min-w-[80px]"
        }`}
    >
      <div className="flex h-full flex-col">
        {/* LOGO */}
        <div className={`pt-7 pb-5 ${isOpen ? "px-6" : "px-0 flex justify-center"}`}>
          <div className={`flex items-center ${isOpen ? "gap-3" : "justify-center"}`}>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-[#E6ECF3] shrink-0">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                className="text-[#1790FF]"
              >
                <path
                  d="M13.5 3.5C15.8 3.5 17.5 5 17.5 7.1C17.5 8.2 17 9.1 16.2 9.8C18.6 10.4 20.5 12.3 20.5 14.8C20.5 18 17.6 20.5 13.8 20.5C10.4 20.5 7.8 18.4 7.2 15.5H10.3C10.8 16.7 12.1 17.5 13.8 17.5C15.8 17.5 17.5 16.3 17.5 14.8C17.5 13.4 15.9 12.3 13.9 12.3H12.5V9.7H13.6C15.2 9.7 16 8.8 16 7.5C16 6.3 15 5.5 13.5 5.5C12 5.5 10.9 6.3 10.6 7.7H7.6C8 5.1 10.3 3.5 13.5 3.5Z"
                  fill="currentColor"
                />
                <path
                  d="M4 12.5C4 8.2 7.5 5 11.7 5H12.2C9.4 5.7 7.5 8 7.5 10.9C7.5 13.8 9.4 16.2 12.1 17H11.7C7.5 17 4 13.8 4 9.5V12.5Z"
                  fill="#5AC8A8"
                />
              </svg>
            </div>
            {isOpen && (
              <h1 className="text-[30px] font-extrabold leading-none tracking-tight text-[#1790FF]">
                SpaNew
              </h1>
            )}
          </div>
        </div>

        {/* INFO ADMIN SYNCED — Chỉ hiện khi sidebar mở rộng */}
        {isOpen && (
          <div className="mx-4 mb-3 rounded-3xl bg-white px-4 py-4 shadow-sm ring-1 ring-[#E8EDF3]">
            <div className="flex items-center gap-3">
              <div className="relative h-14 w-14 overflow-hidden rounded-full ring-2 ring-white shadow">
                <Image
                  src={getAvatarUrl(adminProfile.HINH_ANH)}
                  alt={adminProfile.HO_TEN}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm italic text-[#7B8794]">
                  {adminProfile.VAI_TRO}
                </p>
                <h2 className="truncate text-[18px] font-bold text-[#111827]">
                  {adminProfile.HO_TEN}
                </h2>
              </div>
            </div>
          </div>
        )}

        {/* MENU */}
        <nav className={`flex-1 overflow-y-auto pb-6 pt-2 ${isOpen ? "px-4" : "px-2"}`}>
          <div className={`${isOpen ? "space-y-2" : "space-y-1 flex flex-col items-center"}`}>
            {filteredMenuItems.map((item) => {
              const Icon = item.icon;
              const isDashboard = item.href === "/admin";
              const isActive = isDashboard
                ? pathname === "/admin"
                : pathname === item.href ||
                pathname.startsWith(item.href + "/");

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={!isOpen ? item.name : undefined}
                  className={`group flex items-center rounded-2xl transition-all duration-200 ${isOpen
                    ? `gap-3 px-4 py-3 text-[15px] font-medium ${isActive
                      ? "bg-[#EEF6FF] text-[#1790FF] shadow-sm ring-1 ring-[#D8EAFE]"
                      : "text-[#1F2937] hover:bg-white hover:shadow-sm hover:ring-1 hover:ring-[#E8EDF3]"
                    }`
                    : `justify-center p-3 ${isActive
                      ? "bg-[#EEF6FF] text-[#1790FF] shadow-sm ring-1 ring-[#D8EAFE]"
                      : "text-[#1F2937] hover:bg-white hover:shadow-sm hover:ring-1 hover:ring-[#E8EDF3]"
                    }`
                    }`}
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl transition-all shrink-0 ${isActive
                      ? "bg-[#1790FF] text-white"
                      : "bg-[#F3F6FA] text-[#111827] group-hover:bg-[#EAF3FF] group-hover:text-[#1790FF]"
                      }`}
                  >
                    <Icon size={19} strokeWidth={2.1} />
                  </span>
                  {isOpen && (
                    <span className="leading-snug whitespace-nowrap">
                      {item.name}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </aside>
  );
}
