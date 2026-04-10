"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ChevronDown,
  Bell,
  Mail,
  Menu,
  CheckCircle2,
  User,
  LogOut,
  X,
  Lock,
  Camera,
  Eye,
  EyeOff,
  PhoneCall,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";
import {
  getConsultCallSocketUrl,
  layDanhSachYeuCauGoi,
} from "src/app/services/call.service";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

type HeaderAdminProps = {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
};

// ... Các Types (LienHeItem, LichHenItem, AdminProfile) giữ nguyên của bạn ...
type LienHeItem = {
  ID: number;
  HO_TEN: string;
  EMAIL: string;
  NOI_DUNG: string;
  TIEU_DE?: string;
  DA_DOC: boolean;
  createdAt?: string;
};
type LichHenItem = {
  ID: number;
  MA_LICH_HEN?: string;
  NGAY_HEN?: string;
  GIO_BAT_DAU?: string;
  GIO_KET_THUC?: string;
  TRANG_THAI?: string;
  createdAt?: string;
  KHACH_HANG?: { HO_TEN?: string; SO_DIEN_THOAI?: string };
  DICH_VU?: { TEN_DICH_VU?: string };
};
type AdminProfile = {
  HO_TEN: string;
  HINH_ANH: string | null;
  EMAIL?: string;
  VAI_TRO?: string;
};

function extractArray<T>(response: any): T[] {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  return [];
}
function extractMeta(response: any) {
  return (
    response?.pagination ??
    response?.meta ??
    response?.data?.pagination ??
    response?.data?.meta ??
    {}
  );
}
function formatNgayHen(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("vi-VN");
}

// HÀM TIỆN ÍCH LẤY TOKEN VÀ TẠO HEADER (ĐỂ FIX LỖI 401)
const getAuthHeaders = () => {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
};

export default function HeaderAdmin({
  isSidebarOpen,
  onToggleSidebar,
}: HeaderAdminProps) {
  const router = useRouter();

  const messageDropdownRef = useRef<HTMLDivElement | null>(null);
  const notificationDropdownRef = useRef<HTMLDivElement | null>(null);
  const profileDropdownRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [messageCount, setMessageCount] = useState(0);
  const [openMessage, setOpenMessage] = useState(false);
  const [messageItems, setMessageItems] = useState<LienHeItem[]>([]);
  const [messageLoading, setMessageLoading] = useState(false);

  const [notificationCount, setNotificationCount] = useState(0);
  const [openNotification, setOpenNotification] = useState(false);
  const [appointmentItems, setAppointmentItems] = useState<LichHenItem[]>([]);
  const [notificationLoading, setNotificationLoading] = useState(false);

  const [callCount, setCallCount] = useState(0);
  const consultSocketRef = useRef<Socket | null>(null);

  const [openProfileMenu, setOpenProfileMenu] = useState(false);
  const [openProfileModal, setOpenProfileModal] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [adminProfile, setAdminProfile] = useState<AdminProfile>({
    HO_TEN: "Đang tải...",
    HINH_ANH: null,
    EMAIL: "Đang tải...",
    VAI_TRO: "...",
  });

  const [passwords, setPasswords] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passStatus, setPassStatus] = useState<{
    type: "error" | "success" | null;
    msg: string;
  }>({ type: null, msg: "" });
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const getAuthUserId = () => {
    if (typeof window !== "undefined") {
      const userStr = localStorage.getItem("user");
      if (userStr) return JSON.parse(userStr).ID;
    }
    return null;
  };

  const fetchPendingCalls = async () => {
    try {
      const response = await layDanhSachYeuCauGoi({
        status: "PENDING",
        limit: 1,
      });
      const meta = extractMeta(response);
      setCallCount(Number(meta.total || 0));
    } catch (error) {}
  };

  useEffect(() => {
    fetchPendingCalls();
    const socket = io(getConsultCallSocketUrl(), {
      transports: ["websocket", "polling"],
    });
    consultSocketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("consult_call:join_admin");
    });
    socket.on("consult_call:new", () => {
      setCallCount((prev) => prev + 1);
    });
    socket.on("consult_call:updated", fetchPendingCalls);
    socket.on("consult_call:cancelled", fetchPendingCalls);
    socket.on("consult_call:ended", fetchPendingCalls);

    return () => {
      socket.disconnect();
    };
  }, []);

  // ===================== API CÓ ĐÍNH KÈM TOKEN =====================
  const fetchAdminProfile = async () => {
    const userId = getAuthUserId();
    if (!userId) {
      setAdminProfile((prev) => ({ ...prev, HO_TEN: "Cần đăng nhập" }));
      return;
    }

    try {
      const res = await fetch(`${API_URL}/auth/profile?id=${userId}`, {
        cache: "no-store",
        headers: getAuthHeaders(), // <-- SỬ DỤNG HÀM TẠO HEADER Ở ĐÂY
      });

      if (res.ok) {
        const json = await res.json();
        const data = json.data || json;

        setAdminProfile({
          HO_TEN: data.HO_TEN || data.TEN_DANG_NHAP || "Administrator",
          HINH_ANH: data.HINH_ANH || null,
          EMAIL: data.EMAIL || "Chưa cập nhật email",
          VAI_TRO:
            data.VAI_TRO === "super_admin"
              ? "Chủ Spa"
              : data.VAI_TRO === "admin"
                ? "Quản trị viên"
                : "Nhân viên",
        });
      } else {
        setAdminProfile((prev) => ({ ...prev, HO_TEN: "Không tìm thấy user" }));
      }
    } catch (error) {
      console.error("Lỗi lấy thông tin admin:", error);
    }
  };

  const fetchUnread = async () => {
    try {
      const res = await fetch(`${API_URL}/lien-he/unread-count`, {
        cache: "no-store",
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      setMessageCount(Number(json?.count || 0));
    } catch (error) {}
  };

  const markMessageAsRead = async (id: number) => {
    try {
      const res = await fetch(`${API_URL}/lien-he/${id}/read`, {
        method: "PUT",
        headers: getAuthHeaders(),
      });
      if (res.ok) fetchUnread();
    } catch (error) {}
  };

  const fetchNotificationCount = async () => {
    try {
      const res = await fetch(`${API_URL}/lich-hen/notifications/count`, {
        cache: "no-store",
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      setNotificationCount(Number(json?.count || 0));
    } catch (error) {}
  };

  const markNotificationAsRead = async (id: number) => {
    try {
      const res = await fetch(`${API_URL}/lich-hen/notifications/${id}/read`, {
        method: "PUT",
        headers: getAuthHeaders(),
      });
      if (res.ok) fetchNotificationCount();
    } catch (error) {}
  };

  const fetchMessages = async () => {
    try {
      setMessageLoading(true);
      const res = await fetch(`${API_URL}/lien-he?page=1&limit=6`, {
        cache: "no-store",
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      setMessageItems(extractArray<LienHeItem>(json));
    } catch (err) {
      setMessageItems([]);
    } finally {
      setMessageLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      setNotificationLoading(true);
      const res = await fetch(`${API_URL}/lich-hen/notifications?limit=6`, {
        cache: "no-store",
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      setAppointmentItems(extractArray<LichHenItem>(json));
    } catch (error) {
      setAppointmentItems([]);
    } finally {
      setNotificationLoading(false);
    }
  };

  // ====================================================================

  useEffect(() => {
    fetchAdminProfile();
    fetchUnread();
    fetchNotificationCount();

    const timer = setInterval(() => {
      fetchUnread();
      fetchNotificationCount();
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!messageDropdownRef.current?.contains(target)) setOpenMessage(false);
      if (!notificationDropdownRef.current?.contains(target))
        setOpenNotification(false);
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(target)
      ) {
        setOpenProfileMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const toggleMessageDropdown = async () => {
    const next = !openMessage;
    setOpenMessage(next);
    if (next) {
      setOpenNotification(false);
      setOpenProfileMenu(false);
      await fetchMessages();
      await fetchUnread();
    }
  };

  const toggleNotificationDropdown = async () => {
    const next = !openNotification;
    setOpenNotification(next);
    if (next) {
      setOpenMessage(false);
      setOpenProfileMenu(false);
      await fetchNotifications();
      await fetchNotificationCount();
    }
  };

  const toggleProfileMenu = () => {
    const next = !openProfileMenu;
    setOpenProfileMenu(next);
    if (next) {
      setOpenMessage(false);
      setOpenNotification(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    router.push("/login");
  };

  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const userId = getAuthUserId();
    if (!userId) {
      alert("Không xác định được danh tính. Vui lòng đăng nhập lại!");
      return;
    }

    setIsUploadingAvatar(true);

    try {
      const base64Image = await convertFileToBase64(file);
      setAdminProfile((prev) => ({ ...prev, HINH_ANH: base64Image }));

      const res = await fetch(`${API_URL}/auth/upload-avatar`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ id: userId, hinhAnh: base64Image }),
      });

      if (!res.ok) throw new Error("Lỗi tải ảnh lên");

      await fetchAdminProfile();
      window.dispatchEvent(new Event("profileUpdated"));
    } catch (error) {
      console.error(error);
      alert("Không thể tải ảnh lên. Vui lòng thử lại!");
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassStatus({ type: null, msg: "" });

    const userId = getAuthUserId();
    if (!userId)
      return setPassStatus({
        type: "error",
        msg: "Lỗi: Không tìm thấy ID tài khoản.",
      });

    if (
      !passwords.oldPassword ||
      !passwords.newPassword ||
      !passwords.confirmPassword
    ) {
      return setPassStatus({
        type: "error",
        msg: "Vui lòng nhập đủ các trường mật khẩu.",
      });
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      return setPassStatus({
        type: "error",
        msg: "Mật khẩu xác nhận không khớp.",
      });
    }

    setIsChangingPass(true);
    try {
      const res = await fetch(`${API_URL}/auth/change-password`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          id: userId,
          oldPassword: passwords.oldPassword,
          newPassword: passwords.newPassword,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Lỗi đổi mật khẩu!");

      setPassStatus({ type: "success", msg: "Đổi mật khẩu thành công!" });
      setPasswords({ oldPassword: "", newPassword: "", confirmPassword: "" });
      setShowOldPass(false);
      setShowNewPass(false);
      setShowConfirmPass(false);
    } catch (error: any) {
      setPassStatus({
        type: "error",
        msg: error.message || "Lỗi xử lý hệ thống.",
      });
    } finally {
      setIsChangingPass(false);
    }
  };

  const getAvatarUrl = (avatarPath: string | null) => {
    if (!avatarPath) return "https://i.pravatar.cc/150?img=12";
    if (avatarPath.startsWith("data:image")) return avatarPath;
    if (avatarPath.startsWith("blob:") || avatarPath.startsWith("http"))
      return avatarPath;
    return avatarPath.startsWith("/")
      ? `${API_URL}${avatarPath}`
      : `${API_URL}/${avatarPath}`;
  };

  return (
    <>
      <header className="flex h-[86px] items-center justify-between border-b border-[#E6EBF2] bg-white px-8 shadow-sm">
        <div className="flex items-center gap-5">
          <button
            onClick={onToggleSidebar}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-blue-600 shadow-sm ring-1 ring-gray-200 transition-all hover:bg-blue-50 hover:ring-blue-200"
          >
            <Menu size={22} strokeWidth={2.3} />
          </button>

          <h2 className="text-[18px] font-semibold text-gray-800 tracking-tight">
            Trang Quản Trị
          </h2>
        </div>

        <div className="flex items-center gap-5">
          {/* CALL NOTIFICATION */}
          <button
            onClick={() => router.push("/admin/call")}
            className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-600 shadow-sm ring-1 ring-gray-200 transition-all hover:bg-gray-50 hover:ring-indigo-300 hover:text-indigo-600"
            title="Cuộc gọi tư vấn"
          >
            <PhoneCall size={20} />
            {callCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 px-1 text-[10px] font-bold text-white shadow-md shadow-indigo-500/40 animate-pulse">
                {callCount > 99 ? "99+" : callCount}
              </span>
            )}
          </button>

          {/* MESSAGE BOX */}
          <div className="relative" ref={messageDropdownRef}>
            <button
              onClick={toggleMessageDropdown}
              className="group relative flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-gray-700 shadow-sm ring-1 ring-gray-200 transition-all hover:bg-gray-50 hover:ring-blue-300"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
                <Mail size={16} />
              </span>
              <span className="text-[14px] font-medium hidden md:block">
                Tin nhắn
              </span>
              <ChevronDown size={16} className="text-gray-400" />
              {messageCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 px-1.5 text-[11px] font-bold text-white shadow-md shadow-blue-500/30 animate-pulse">
                  {messageCount > 99 ? "99+" : messageCount}
                </span>
              )}
            </button>

            {openMessage && (
              <div className="absolute right-0 z-50 mt-3 w-[380px] origin-top-right overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-gray-100 transition-all duration-200 ease-out">
                <div className="bg-gradient-to-r from-blue-50 to-white p-4 border-b border-gray-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                        <Mail size={16} />
                      </div>
                      <div>
                        <h3 className="text-[15px] font-bold text-gray-800">
                          Hộp thư
                        </h3>
                        <p className="text-[12px] font-medium text-blue-600">
                          {messageCount} tin nhắn chưa đọc
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setOpenMessage(false);
                        router.push("/admin/lien_he");
                      }}
                      className="text-[13px] font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      Xem tất cả
                    </button>
                  </div>
                </div>

                <div className="max-h-[380px] overflow-y-auto custom-scrollbar">
                  {messageLoading ? (
                    <div className="flex justify-center py-8">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
                    </div>
                  ) : messageItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-gray-500">
                      <CheckCircle2 size={32} className="text-green-400 mb-2" />
                      <p className="text-[14px]">Bạn đã đọc hết tin nhắn!</p>
                    </div>
                  ) : (
                    messageItems.map((item) => (
                      <div
                        key={item.ID}
                        onClick={() => {
                          setOpenMessage(false);
                          if (!item.DA_DOC) markMessageAsRead(item.ID);
                          router.push(
                            `/admin/lien_he?id=${item.ID}#row-${item.ID}`,
                          );
                        }}
                        className={`group cursor-pointer border-b border-gray-50 p-4 transition-colors hover:bg-blue-50/50 ${!item.DA_DOC ? "bg-blue-50/30" : ""}`}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <strong
                            className={`text-[14px] ${!item.DA_DOC ? "text-gray-900 font-bold" : "text-gray-700"}`}
                          >
                            {item.HO_TEN}
                          </strong>
                          {!item.DA_DOC && (
                            <span className="mt-1.5 h-2 w-2 rounded-full bg-blue-600 shadow-[0_0_4px_#2563eb]" />
                          )}
                        </div>
                        <div className="text-[13px] font-medium text-gray-600 mb-1">
                          {item.TIEU_DE || "Không có tiêu đề"}
                        </div>
                        <div className="line-clamp-2 text-[13px] text-gray-500 group-hover:text-gray-700">
                          {item.NOI_DUNG}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* NOTIFICATION BOX */}
          <div className="relative" ref={notificationDropdownRef}>
            <button
              onClick={toggleNotificationDropdown}
              className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-600 shadow-sm ring-1 ring-gray-200 transition-all hover:bg-gray-50 hover:ring-rose-300 hover:text-rose-500"
            >
              <Bell size={20} />
              {notificationCount > 0 ? (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-1 text-[10px] font-bold text-white shadow-md shadow-rose-500/40">
                  {notificationCount > 99 ? "99+" : notificationCount}
                </span>
              ) : (
                <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
              )}
            </button>

            {openNotification && (
              <div className="absolute right-0 z-50 mt-3 w-[380px] origin-top-right overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-gray-100 transition-all duration-200 ease-out">
                <div className="bg-gradient-to-r from-rose-50 to-white p-4 border-b border-gray-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-rose-100 flex items-center justify-center text-rose-600">
                        <Bell size={16} />
                      </div>
                      <div>
                        <h3 className="text-[15px] font-bold text-gray-800">
                          Thông báo
                        </h3>
                        <p className="text-[12px] font-medium text-rose-600">
                          {notificationCount} lịch hẹn mới
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setOpenNotification(false);
                        router.push("/admin/lich_hen");
                      }}
                      className="text-[13px] font-semibold text-rose-600 hover:text-rose-800 hover:underline"
                    >
                      Xem tất cả
                    </button>
                  </div>
                </div>

                <div className="max-h-[380px] overflow-y-auto custom-scrollbar">
                  {notificationLoading ? (
                    <div className="flex justify-center py-8">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-rose-600 border-t-transparent"></div>
                    </div>
                  ) : appointmentItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-gray-500">
                      <CheckCircle2 size={32} className="text-gray-300 mb-2" />
                      <p className="text-[14px]">Không có thông báo mới</p>
                    </div>
                  ) : (
                    appointmentItems.map((item) => (
                      <div
                        key={item.ID}
                        onClick={() => {
                          setOpenNotification(false);
                          markNotificationAsRead(item.ID);
                          router.push(
                            `/admin/lich_hen?id=${item.ID}#row-${item.ID}`,
                          );
                        }}
                        className="cursor-pointer border-b border-gray-50 p-4 transition-colors hover:bg-rose-50/40"
                      >
                        <div className="flex items-start justify-between gap-3 mb-1">
                          <div className="font-bold text-gray-800 text-[14px]">
                            {item.KHACH_HANG?.HO_TEN || "Khách hàng"}
                          </div>
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-500 shadow-[0_0_4px_#f43f5e]" />
                        </div>
                        <div className="text-[13px] font-medium text-gray-600">
                          {item.DICH_VU?.TEN_DICH_VU || "Đặt lịch mới"}
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[12px]">
                          <span className="text-gray-500 font-medium">
                            {formatNgayHen(item.NGAY_HEN)}{" "}
                            {item.GIO_BAT_DAU ? `- ${item.GIO_BAT_DAU}` : ""}
                          </span>
                          {item.MA_LICH_HEN && (
                            <span className="rounded-md bg-gray-100 px-2 py-0.5 text-gray-500 font-mono">
                              {item.MA_LICH_HEN}
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ADMIN PROFILE */}
          <div className="relative" ref={profileDropdownRef}>
            <button
              onClick={toggleProfileMenu}
              className="flex items-center gap-3 rounded-full bg-white pl-2 pr-4 py-1.5 shadow-sm ring-1 ring-gray-200 transition-all hover:bg-gray-50 hover:ring-blue-300"
            >
              <div className="relative h-9 w-9 overflow-hidden rounded-full ring-2 ring-white shadow-sm">
                <Image
                  src={getAvatarUrl(adminProfile.HINH_ANH)}
                  alt={adminProfile.HO_TEN}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <span className="text-[14px] font-semibold text-gray-700">
                {adminProfile.HO_TEN}
              </span>
              <ChevronDown size={16} className="text-gray-400" />
            </button>

            {/* Profile Menu Dropdown */}
            {openProfileMenu && (
              <div className="absolute right-0 z-50 mt-3 w-56 origin-top-right overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-gray-200 transition-all duration-200 ease-out">
                <div className="border-b border-gray-100 px-4 py-3">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {adminProfile.HO_TEN}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {adminProfile.EMAIL}
                  </p>
                </div>
                <div className="p-1">
                  <button
                    onClick={() => {
                      setOpenProfileMenu(false);
                      setOpenProfileModal(true);
                      setPassStatus({ type: null, msg: "" });
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                  >
                    <User size={16} /> Hồ sơ của tôi
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-rose-600 hover:bg-rose-50 transition-colors mt-1"
                  >
                    <LogOut size={16} /> Đăng xuất
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MY PROFILE MODAL */}
      {openProfileModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 bg-gray-50/50">
              <h3 className="text-lg font-bold text-gray-800">
                Hồ sơ Quản trị
              </h3>
              <button
                onClick={() => setOpenProfileModal(false)}
                className="rounded-full p-1.5 text-gray-400 hover:bg-gray-200 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="px-6 py-6">
              <div className="flex flex-col items-center mb-8">
                <div
                  className="group relative mb-3 h-24 w-24 overflow-hidden rounded-full ring-4 ring-blue-50 shadow-md cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Image
                    src={getAvatarUrl(adminProfile.HINH_ANH)}
                    alt={adminProfile.HO_TEN}
                    fill
                    className="object-cover transition-all group-hover:scale-105 group-hover:blur-[2px]"
                    unoptimized
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                    <Camera className="text-white" size={28} />
                  </div>
                  {isUploadingAvatar && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/60">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
                    </div>
                  )}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAvatarChange}
                    accept="image/*"
                    className="hidden"
                  />
                </div>
                <h4 className="text-lg font-bold text-gray-900">
                  {adminProfile.HO_TEN}
                </h4>
                <p className="text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full mt-1">
                  {adminProfile.VAI_TRO}
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  {adminProfile.EMAIL}
                </p>
              </div>

              <div className="border-t border-gray-100 pt-6">
                <h5 className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-4">
                  <Lock size={16} className="text-gray-500" /> Đổi mật khẩu
                </h5>

                {passStatus.msg && (
                  <div
                    className={`mb-4 rounded-lg px-4 py-2.5 text-sm font-medium ${passStatus.type === "error" ? "bg-rose-50 text-rose-600 border border-rose-100" : "bg-emerald-50 text-emerald-600 border border-emerald-100"}`}
                  >
                    {passStatus.msg}
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="relative">
                    <label className="mb-1.5 block text-xs font-medium text-gray-600">
                      Mật khẩu hiện tại
                    </label>
                    <input
                      type={showOldPass ? "text" : "password"}
                      value={passwords.oldPassword}
                      onChange={(e) =>
                        setPasswords({
                          ...passwords,
                          oldPassword: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 pl-4 pr-10 py-2 text-sm outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOldPass(!showOldPass)}
                      className="absolute bottom-[9px] right-3 text-gray-400 hover:text-gray-600"
                    >
                      {showOldPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  <div className="relative">
                    <label className="mb-1.5 block text-xs font-medium text-gray-600">
                      Mật khẩu mới
                    </label>
                    <input
                      type={showNewPass ? "text" : "password"}
                      value={passwords.newPassword}
                      onChange={(e) =>
                        setPasswords({
                          ...passwords,
                          newPassword: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 pl-4 pr-10 py-2 text-sm outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute bottom-[9px] right-3 text-gray-400 hover:text-gray-600"
                    >
                      {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  <div className="relative">
                    <label className="mb-1.5 block text-xs font-medium text-gray-600">
                      Xác nhận mật khẩu mới
                    </label>
                    <input
                      type={showConfirmPass ? "text" : "password"}
                      value={passwords.confirmPassword}
                      onChange={(e) =>
                        setPasswords({
                          ...passwords,
                          confirmPassword: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 pl-4 pr-10 py-2 text-sm outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute bottom-[9px] right-3 text-gray-400 hover:text-gray-600"
                    >
                      {showConfirmPass ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isChangingPass}
                    className="mt-2 w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 disabled:bg-blue-300"
                  >
                    {isChangingPass ? "Đang xử lý..." : "Lưu thay đổi"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
