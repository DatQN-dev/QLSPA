"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import "./dat-lich.css";
import Header from "../../components/Header/Header";

const API_URL = "http://localhost:3000";
const DEPOSIT_AMOUNT = 50000; // Mức cọc cố định 50k

// --- ICONS ---
const IconSearch = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="11" cy="11" r="8"></circle>
    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
  </svg>
);
const IconCalendar = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
    <line x1="16" y1="2" x2="16" y2="6"></line>
    <line x1="8" y1="2" x2="8" y2="6"></line>
    <line x1="3" y1="10" x2="21" y2="10"></line>
  </svg>
);
const IconClock = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10"></circle>
    <polyline points="12 6 12 12 16 14"></polyline>
  </svg>
);
const IconMoney = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="12" y1="1" x2="12" y2="23"></line>
    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
  </svg>
);
const IconEdit = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
  </svg>
);
const IconCheck = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
);
const IconCreditCard = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
    <line x1="1" y1="10" x2="23" y2="10"></line>
  </svg>
);

// --- TYPES ---
type BookingStep = 1 | 2 | 3;
type ViewMode = "booking" | "history" | "lookup";

type LoaiDichVu = {
  ID: number;
  TEN_LOAI_DICH_VU?: string;
  TEN_LOAI?: string;
  TEN_DANH_MUC?: string;
  MO_TA?: string | null;
};

type DichVu = {
  ID: number;
  MA_DICH_VU?: string;
  TEN_DICH_VU: string;
  MO_TA?: string | null;
  GIA_DICH_VU?: number;
  THOI_LUONG_PHUT?: number;
  DANG_HOAT_DONG?: boolean;
  LOAI_DICH_VU_ID: number;
  HINH_ANH_URL?: string | null;
  LOAI_DICH_VU?: LoaiDichVu;
};

type FormState = {
  DICH_VU_ID: number | null;
  NGAY_HEN: string;
  GIO_BAT_DAU: string;
  GIO_KET_THUC: string;
  GHI_CHU: string;
  HO_TEN: string;
  SO_DIEN_THOAI: string;
  EMAIL: string;
  DIA_CHI: string;
};

type LichHenHistory = {
  ID: string | number;
  NGAY_HEN: string;
  GIO_BAT_DAU: string;
  GIO_KET_THUC: string;
  TRANG_THAI: string;
  DICH_VU_NAME: string;
  GIA_TIEN: number;
  HINH_ANH_URL?: string | null;
};

// --- MOCK CATEGORIES/SERVICES ---
const fallbackCategories: LoaiDichVu[] = [
  { ID: 1, TEN_LOAI_DICH_VU: "Chăm sóc da mặt" },
];
const fallbackServices: DichVu[] = [];

// --- UTILS ---
function normalizeList<T>(payload: any): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload?.data && Array.isArray(payload.data)) return payload.data;
  if (payload?.data?.data && Array.isArray(payload.data.data))
    return payload.data.data;
  return [];
}

function formatCurrency(value?: number) {
  return value == null
    ? "Liên hệ"
    : `${new Intl.NumberFormat("vi-VN").format(Number(value))} VNĐ`;
}

function formatDuration(value?: number) {
  return !value ? "-- phút" : `${value} phút`;
}

function getCategoryName(category?: LoaiDichVu | null) {
  return (
    category?.TEN_LOAI_DICH_VU ||
    category?.TEN_LOAI ||
    category?.TEN_DANH_MUC ||
    "Loại dịch vụ"
  );
}

function getImageSrc(path?: string | null) {
  if (!path)
    return "https://images.unsplash.com/photo-1540555700478-4be289fbecef?q=80&w=500&auto=format&fit=crop";
  const trimmed = String(path).trim();
  if (trimmed.startsWith("http")) return trimmed;
  return trimmed.startsWith("/")
    ? `${API_URL}${trimmed}`
    : `${API_URL}/${trimmed}`;
}

function formatDisplayDate(dateStr: string) {
  if (!dateStr) return "";
  return String(dateStr).substring(0, 10).split("-").reverse().join("/");
}

// Cập nhật bộ trạng thái chuẩn
function translateStatus(status: string) {
  switch (status) {
    case "PENDING":
      return "Chưa xác nhận";
    case "DEPOSITED":
      return "Đã đặt cọc";
    case "CONFIRMED":
      return "Đã xác nhận";
    case "COMPLETED":
      return "Đã hoàn thành";
    case "CANCELLED":
      return "Đã hủy";
    default:
      return status || "Chưa xác nhận";
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case "COMPLETED":
      return { bg: "#e6f4ea", text: "#1e8e3e" };
    case "CONFIRMED":
      return { bg: "#e3f2fd", text: "#f57c00" };
    case "DEPOSITED":
      return { bg: "#f9f0ff", text: "#722ed1" };
    case "CANCELLED":
      return { bg: "#fce8e6", text: "#d93025" };
    case "PENDING":
    default:
      return { bg: "#fff3e0", text: "#e65100" };
  }
}

const stepVariants = {
  hidden: { opacity: 0, x: 20 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3, ease: "easeOut" } },
  exit: { opacity: 0, x: -20, transition: { duration: 0.2 } },
};

// --- COMPONENT CHÍNH ---
export default function DatLichPage() {
  const [viewMode, setViewMode] = useState<ViewMode>("booking");
  const [step, setStep] = useState<BookingStep>(1);
  const [submitting, setSubmitting] = useState(false);
  const [isPaying, setIsPaying] = useState(false); // Trạng thái đang tải link thanh toán
  const [loading, setLoading] = useState(true);

  const [toast, setToast] = useState<{
    message: string;
    type: "error" | "success" | "";
  }>({ message: "", type: "" });
  const [categories, setCategories] = useState<LoaiDichVu[]>([]);
  const [services, setServices] = useState<DichVu[]>([]);
  const [historyList, setHistoryList] = useState<LichHenHistory[]>([]);

  // --- STATE CHO TRA CỨU SĐT ---
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupResults, setLookupResults] = useState<LichHenHistory[]>([]);
  const [lookupCustomerName, setLookupCustomerName] = useState("");
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState("");

  const [form, setForm] = useState<FormState>({
    DICH_VU_ID: null,
    NGAY_HEN: "",
    GIO_BAT_DAU: "",
    GIO_KET_THUC: "",
    GHI_CHU: "",
    HO_TEN: "",
    SO_DIEN_THOAI: "",
    EMAIL: "",
    DIA_CHI: "",
  });

  const showToast = (message: string, type: "error" | "success") => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: "", type: "" }), 3000);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cateRes, serviceRes] = await Promise.allSettled([
          fetch(`${API_URL}/loai-dich-vu/paginate?page=1&limit=100`),
          fetch(`${API_URL}/dich-vu/paginate?page=1&limit=1000`),
        ]);

        let cateData: LoaiDichVu[] =
          cateRes.status === "fulfilled" && cateRes.value.ok
            ? normalizeList(await cateRes.value.json())
            : [];
        let serviceData: DichVu[] =
          serviceRes.status === "fulfilled" && serviceRes.value.ok
            ? normalizeList(await serviceRes.value.json())
            : [];

        serviceData = serviceData.filter(
          (item) =>
            item?.ID && item?.LOAI_DICH_VU_ID && item?.DANG_HOAT_DONG !== false,
        );
        if (!serviceData.length) serviceData = fallbackServices;
        if (!cateData.length) cateData = fallbackCategories;

        setCategories(cateData);
        setServices(serviceData);
        setSelectedCategoryId(cateData[0]?.ID ?? null);
      } catch (error) {
        console.error("Lỗi tải dữ liệu:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (viewMode === "history") {
      const fetchHistory = async () => {
        try {
          const userStorage = localStorage.getItem("user");
          if (!userStorage) return;
          const parsedUser = JSON.parse(userStorage);
          const accountId = parsedUser.ID;

          const res = await fetch(`${API_URL}/lich-hen/tai-khoan/${accountId}`);
          if (res.ok) {
            const data = await res.json();
            setHistoryList(normalizeList(data));
          }
        } catch (error) {
          console.error("Lỗi lấy lịch sử:", error);
        }
      };
      fetchHistory();
    }
  }, [viewMode]);

  const filteredServices = useMemo(() => {
    let result = services;
    if (searchQuery.trim()) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter((item) =>
        item.TEN_DICH_VU.toLowerCase().includes(lowerQuery),
      );
    } else if (selectedCategoryId) {
      result = result.filter(
        (item) => Number(item.LOAI_DICH_VU_ID) === Number(selectedCategoryId),
      );
    }
    return result;
  }, [services, selectedCategoryId, searchQuery]);

  const selectedService = useMemo(
    () => services.find((item) => item.ID === form.DICH_VU_ID) || null,
    [services, form.DICH_VU_ID],
  );

  useEffect(() => {
    if (filteredServices.length > 0 && form.DICH_VU_ID !== null) {
      if (!filteredServices.some((item) => item.ID === form.DICH_VU_ID)) {
        setForm((prev) => ({ ...prev, DICH_VU_ID: null }));
      }
    }
  }, [filteredServices, form.DICH_VU_ID]);

  useEffect(() => {
    if (!selectedService?.THOI_LUONG_PHUT || !form.GIO_BAT_DAU) return;
    const [hours, minutes] = form.GIO_BAT_DAU.split(":").map(Number);
    if (Number.isNaN(hours) || Number.isNaN(minutes)) return;

    const start = new Date();
    start.setHours(hours, minutes, 0, 0);
    start.setMinutes(start.getMinutes() + selectedService.THOI_LUONG_PHUT);

    const computedEnd = `${String(start.getHours()).padStart(2, "0")}:${String(start.getMinutes()).padStart(2, "0")}`;
    setForm((prev) =>
      prev.GIO_KET_THUC === computedEnd
        ? prev
        : { ...prev, GIO_KET_THUC: computedEnd },
    );
  }, [form.GIO_BAT_DAU, selectedService?.THOI_LUONG_PHUT]);

  useEffect(() => {
    // 1. Lấy các tham số MoMo trả về trên thanh địa chỉ
    const params = new URLSearchParams(window.location.search);
    const resultCode = params.get("resultCode");
    const orderId = params.get("orderId"); // LH_34_...

    const verifyPayment = async () => {
      if (resultCode === "0" && orderId) {
        try {
          const idLichHen = orderId.split("_")[1];
          const res = await fetch(`${API_URL}/lich-hen/${idLichHen}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ TRANG_THAI: "DEPOSITED" }),
          });

          if (res.ok) {
            showToast("🎉 Thanh toán đặt cọc thành công!", "success");
            window.history.replaceState(
              {},
              document.title,
              window.location.pathname,
            );
            setViewMode("history");
          }
        } catch (error) {
          console.error("Lỗi xác thực thanh toán:", error);
        }
      }
    };

    verifyPayment();
  }, []);
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const validateStep1 = () => {
    if (!form.DICH_VU_ID)
      return (showToast("Vui lòng chọn 1 dịch vụ bạn nhé!", "error"), false);
    if (!form.NGAY_HEN)
      return (showToast("Vui lòng chọn ngày hẹn.", "error"), false);
    if (!form.GIO_BAT_DAU)
      return (showToast("Vui lòng chọn giờ bắt đầu.", "error"), false);
    if (form.GIO_BAT_DAU >= form.GIO_KET_THUC)
      return (showToast("Giờ kết thúc không hợp lệ.", "error"), false);
    return true;
  };

  const validateStep2 = () => {
    if (!form.HO_TEN.trim())
      return (showToast("Vui lòng nhập họ tên của bạn.", "error"), false);
    if (!form.SO_DIEN_THOAI.trim())
      return (
        showToast("Vui lòng nhập số điện thoại để Spa liên hệ.", "error"),
        false
      );
    return true;
  };

  // --- HÀM THANH TOÁN MOMO ---
  const handlePayment = async (idLichHen: string | number) => {
    setIsPaying(true);
    try {
      showToast("Đang tạo liên kết thanh toán MoMo...", "success");
      const res = await fetch(`${API_URL}/lich-hen/thanh-toan-momo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idLichHen: Number(idLichHen),
          soTien: DEPOSIT_AMOUNT,
        }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Lỗi khi gọi API MoMo");
      if (data.payUrl) {
        window.location.href = data.payUrl; // Chuyển hướng sang trang quét mã QR MoMo
      } else {
        throw new Error("Không nhận được đường dẫn thanh toán");
      }
    } catch (error: any) {
      showToast(
        error.message || "Có lỗi xảy ra khi kết nối thanh toán.",
        "error",
      );
      setIsPaying(false);
    }
  };

  // --- SUBMIT ĐẶT LỊCH (HỖ TRỢ THANH TOÁN LUÔN HOẶC TRẢ SAU) ---
  const submitBooking = async (payOnline: boolean) => {
    if (!selectedService) return;
    setSubmitting(true);
    try {
      let accountId = null;
      const userStorage = localStorage.getItem("user");
      if (userStorage) {
        const parsedUser = JSON.parse(userStorage);
        accountId = parsedUser.ID;
      }

      // 1. Tạo khách hàng
      const khRes = await fetch(`${API_URL}/khach-hang`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          HO_TEN: form.HO_TEN.trim(),
          SO_DIEN_THOAI: form.SO_DIEN_THOAI.trim(),
          EMAIL: form.EMAIL.trim() || null,
          DIA_CHI: form.DIA_CHI.trim() || null,
          TAI_KHOAN_ID: accountId ? Number(accountId) : null,
        }),
      });
      const khData = await khRes.json();
      if (!khRes.ok) throw new Error(khData?.message || "Lỗi tạo khách hàng.");

      // 2. Tạo lịch hẹn
      const lhRes = await fetch(`${API_URL}/lich-hen`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          KHACH_HANG_ID: khData.ID,
          DICH_VU_ID: selectedService.ID,
          NGAY_HEN: form.NGAY_HEN,
          GIO_BAT_DAU: form.GIO_BAT_DAU,
          GIO_KET_THUC: form.GIO_KET_THUC,
          GHI_CHU: form.GHI_CHU.trim() || null,
        }),
      });
      const lhDataResult = await lhRes.json();
      if (!lhRes.ok)
        throw new Error(lhDataResult?.message || "Lỗi tạo lịch hẹn.");

      // 3. Xử lý logic thanh toán nếu khách chọn
      if (payOnline) {
        await handlePayment(lhDataResult.ID);
        return; // Dừng tại đây vì khách sẽ bị chuyển hướng sang tab khác
      }

      // Nếu không thanh toán online, hiển thị thành công và quay về tab lịch sử
      showToast("🎉 Đặt lịch thành công! Cảm ơn bạn.", "success");
      const newBooking: LichHenHistory = {
        ID: lhDataResult.ID || Date.now().toString(),
        NGAY_HEN: form.NGAY_HEN,
        GIO_BAT_DAU: form.GIO_BAT_DAU,
        GIO_KET_THUC: form.GIO_KET_THUC,
        TRANG_THAI: "PENDING",
        DICH_VU_NAME: selectedService.TEN_DICH_VU,
        GIA_TIEN: selectedService.GIA_DICH_VU || 0,
        HINH_ANH_URL: selectedService.HINH_ANH_URL,
      };

      setHistoryList([newBooking, ...historyList]);
      setViewMode("history");
      setStep(1);
      setForm({
        ...form,
        DICH_VU_ID: null,
        NGAY_HEN: "",
        GIO_BAT_DAU: "",
        GIO_KET_THUC: "",
        GHI_CHU: "",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error: any) {
      showToast(
        error?.message || "Có lỗi xảy ra khi kết nối máy chủ.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupPhone = async () => {
    if (!lookupPhone.trim()) {
      showToast("Vui lòng nhập số điện thoại để tra cứu", "error");
      return;
    }

    setIsLookingUp(true);
    setHasSearched(true);
    setLookupResults([]);
    setLookupCustomerName("");

    try {
      const res = await fetch(
        `${API_URL}/lich-hen/tra-cuu?sdt=${lookupPhone.trim()}`,
      );
      if (!res.ok)
        throw new Error("Không tìm thấy thông tin hoặc có lỗi xảy ra");
      const data = await res.json();

      let list: LichHenHistory[] = [];
      let cusName = "";

      if (data.danh_sach_lich_hen) {
        list = normalizeList(data.danh_sach_lich_hen);
        cusName = data.HO_TEN || data.KHACH_HANG?.HO_TEN || "Khách hàng";
      } else {
        list = normalizeList(data);
        cusName = list[0]?.KHACH_HANG?.HO_TEN || data?.HO_TEN || "Khách hàng";
      }

      setLookupResults(list);
      setLookupCustomerName(cusName);

      if (list.length === 0) {
        showToast("Số điện thoại này chưa có lịch hẹn nào.", "success");
      }
    } catch (error: any) {
      console.error(error);
    } finally {
      setIsLookingUp(false);
    }
  };

  const minDate = new Date().toISOString().split("T")[0];

  return (
    <>
      <Header hasTopbar={false} />

      <AnimatePresence>
        {toast.message && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 20 }}
            exit={{ opacity: 0, y: -50 }}
            style={{
              position: "fixed",
              top: "0",
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 9999,
              padding: "15px 25px",
              borderRadius: "8px",
              backgroundColor: toast.type === "success" ? "#4caf50" : "#f44336",
              color: "#fff",
              fontWeight: "bold",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              fontFamily: "'Times New Roman', Times, serif",
            }}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      <main
        className="spa-booking-page"
        style={{ fontFamily: "'Times New Roman', Times, serif" }}
      >
        <section className="spa-hero spa-hero--booking">
          <div className="spa-hero__bannerShell">
            <img
              src="/banner-dat-lich-spa.png"
              alt="Banner Spa"
              className="spa-hero__bannerImage"
            />
            <div className="spa-hero__overlay-text">
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                Đón Chờ Sự Thư Giãn
              </motion.h1>
            </div>
          </div>
        </section>

        <section className="spa-view-toggle-wrap">
          <div className="spa-container">
            <div
              className="spa-view-toggle"
              style={{ gridTemplateColumns: "repeat(3, 1fr)" }}
            >
              <button
                className={viewMode === "booking" ? "active" : ""}
                onClick={() => setViewMode("booking")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                <IconEdit /> Đặt lịch mới
              </button>
              <button
                className={viewMode === "history" ? "active" : ""}
                onClick={() => setViewMode("history")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                <IconClock /> Lịch sử của tôi
              </button>
              <button
                className={viewMode === "lookup" ? "active" : ""}
                onClick={() => setViewMode("lookup")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                <IconSearch /> Tra cứu
              </button>
            </div>
          </div>
        </section>

        <section className="spa-booking-section">
          <div className="spa-container">
            <AnimatePresence mode="wait">
              {viewMode === "booking" && (
                <motion.div
                  key="bookingFlow"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="spa-progress-wrap">
                    <div className="spa-progress">
                      {[
                        { s: 1, label: "Chọn Dịch Vụ" },
                        { s: 2, label: "Thông Tin" },
                        { s: 3, label: "Xác Nhận" },
                      ].map((p, idx) => (
                        <React.Fragment key={p.s}>
                          <div
                            className={`spa-progress__item ${step >= p.s ? "active" : ""}`}
                          >
                            <span>{p.s}</span>
                            <p>{p.label}</p>
                          </div>
                          {idx < 2 && (
                            <div
                              className={`spa-progress__line ${step > p.s ? "active" : ""}`}
                            />
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  {step === 1 && (
                    <motion.div
                      key="step1"
                      variants={stepVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="spa-panel"
                    >
                      <div className="spa-panel__head">
                        <h2>Lựa chọn Dịch vụ & Thời gian</h2>
                      </div>
                      <div className="spa-booking-grid">
                        <div className="spa-booking-grid__left">
                          <div
                            className="spa-filter-bar"
                            style={{ position: "relative" }}
                          >
                            <div
                              style={{
                                position: "absolute",
                                left: "12px",
                                top: "50%",
                                transform: "translateY(-50%)",
                                color: "#888",
                              }}
                            >
                              <IconSearch />
                            </div>
                            <input
                              type="text"
                              placeholder="Tìm kiếm dịch vụ..."
                              className="spa-search-input"
                              style={{ paddingLeft: "40px" }}
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                            />
                          </div>

                          <div className="spa-category-scroll">
                            {loading ? (
                              <span className="spa-loading">
                                Đang tải danh mục...
                              </span>
                            ) : (
                              categories.map((category) => (
                                <button
                                  key={category.ID}
                                  className={`spa-category-pill ${category.ID === selectedCategoryId ? "active" : ""}`}
                                  onClick={() => {
                                    setSelectedCategoryId(category.ID);
                                    setSearchQuery("");
                                  }}
                                >
                                  {getCategoryName(category)}
                                </button>
                              ))
                            )}
                          </div>

                          <div className="spa-service-grid">
                            {loading ? (
                              <div className="spa-loading">
                                Đang tải dịch vụ...
                              </div>
                            ) : filteredServices.length > 0 ? (
                              filteredServices.map((service) => (
                                <div
                                  key={service.ID}
                                  className={`spa-service-card ${service.ID === form.DICH_VU_ID ? "active" : ""}`}
                                  onClick={() =>
                                    setForm((prev) => ({
                                      ...prev,
                                      DICH_VU_ID: service.ID,
                                    }))
                                  }
                                >
                                  <div className="spa-service-card__imageWrap">
                                    <img
                                      src={getImageSrc(service.HINH_ANH_URL)}
                                      alt={service.TEN_DICH_VU}
                                      loading="lazy"
                                    />
                                  </div>
                                  <div className="spa-service-card__body">
                                    <h3 title={service.TEN_DICH_VU}>
                                      {service.TEN_DICH_VU}
                                    </h3>
                                    <div className="spa-service-card__meta">
                                      <span
                                        className="price"
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "4px",
                                        }}
                                      >
                                        {formatCurrency(service.GIA_DICH_VU)}
                                      </span>
                                      <span
                                        className="duration"
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "4px",
                                        }}
                                      >
                                        <IconClock />{" "}
                                        {formatDuration(
                                          service.THOI_LUONG_PHUT,
                                        )}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="spa-service-card__check">
                                    {service.ID === form.DICH_VU_ID ? (
                                      <IconCheck />
                                    ) : (
                                      "+"
                                    )}
                                  </div>
                                </div>
                              ))
                            ) : (
                              <div className="spa-empty">
                                Không tìm thấy dịch vụ phù hợp.
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="spa-booking-grid__right">
                          <div className="spa-form-card sticky-card">
                            <h3>Lịch trình của bạn</h3>
                            <div className="spa-summary-inline">
                              <span>Dịch vụ đang chọn:</span>
                              <strong
                                style={{
                                  color: form.DICH_VU_ID ? "#333" : "#ff4d4f",
                                }}
                              >
                                {selectedService?.TEN_DICH_VU ||
                                  "Vui lòng tick chọn dịch vụ"}
                              </strong>
                            </div>
                            <hr className="spa-divider" />
                            <div className="spa-field">
                              <label>Ngày hẹn *</label>
                              <input
                                type="date"
                                name="NGAY_HEN"
                                min={minDate}
                                value={form.NGAY_HEN}
                                onChange={handleInputChange}
                              />
                            </div>
                            <div className="spa-two-col">
                              <div className="spa-field">
                                <label>Giờ đến *</label>
                                <input
                                  type="time"
                                  name="GIO_BAT_DAU"
                                  value={form.GIO_BAT_DAU}
                                  onChange={handleInputChange}
                                />
                              </div>
                              <div className="spa-field">
                                <label>Giờ xong</label>
                                <input
                                  type="time"
                                  name="GIO_KET_THUC"
                                  value={form.GIO_KET_THUC}
                                  readOnly
                                  className="read-only-input"
                                />
                              </div>
                            </div>
                            <button
                              type="button"
                              className="spa-btn spa-btn--primary spa-btn--full mt-4"
                              onClick={() => {
                                if (validateStep1()) {
                                  setStep(2);
                                  window.scrollTo({
                                    top: 0,
                                    behavior: "smooth",
                                  });
                                }
                              }}
                            >
                              Tiếp tục bước 2 →
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {step === 2 && (
                    <motion.div
                      key="step2"
                      variants={stepVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="spa-panel"
                    >
                      <div className="spa-panel__head">
                        <h2>Thông Tin Của Bạn</h2>
                      </div>
                      <div className="spa-info-grid">
                        <div className="spa-form-card">
                          <div className="spa-field">
                            <label>Họ và tên *</label>
                            <input
                              type="text"
                              name="HO_TEN"
                              value={form.HO_TEN}
                              onChange={handleInputChange}
                              placeholder="Nhập họ tên"
                            />
                          </div>
                          <div className="spa-two-col">
                            <div className="spa-field">
                              <label>Số điện thoại *</label>
                              <input
                                type="tel"
                                name="SO_DIEN_THOAI"
                                value={form.SO_DIEN_THOAI}
                                onChange={handleInputChange}
                                placeholder="SĐT"
                              />
                            </div>
                            <div className="spa-field">
                              <label>Email</label>
                              <input
                                type="email"
                                name="EMAIL"
                                value={form.EMAIL}
                                onChange={handleInputChange}
                                placeholder="Email"
                              />
                            </div>
                          </div>
                          <div className="spa-field">
                            <label>Địa chỉ</label>
                            <input
                              type="text"
                              name="DIA_CHI"
                              value={form.DIA_CHI}
                              onChange={handleInputChange}
                              placeholder="Địa chỉ của bạn"
                            />
                          </div>
                          <div className="spa-field">
                            <label>Ghi chú (Tùy chọn)</label>
                            <textarea
                              name="GHI_CHU"
                              rows={3}
                              value={form.GHI_CHU}
                              onChange={handleInputChange}
                              placeholder="Yêu cầu đặc biệt..."
                            />
                          </div>
                          <div className="spa-actions">
                            <button
                              type="button"
                              className="spa-btn spa-btn--ghost"
                              onClick={() => setStep(1)}
                            >
                              ← Quay lại
                            </button>
                            <button
                              type="button"
                              className="spa-btn spa-btn--primary"
                              onClick={() => validateStep2() && setStep(3)}
                            >
                              Đến bước xác nhận →
                            </button>
                          </div>
                        </div>

                        <div className="spa-summary-card sticky-card">
                          <h3>Tóm tắt lịch hẹn</h3>
                          <div className="summary-list">
                            <p>
                              <span>Dịch vụ:</span>{" "}
                              <strong>{selectedService?.TEN_DICH_VU}</strong>
                            </p>
                            <p>
                              <span>Ngày hẹn:</span>{" "}
                              <strong>
                                {formatDisplayDate(form.NGAY_HEN)}
                              </strong>
                            </p>
                            <p>
                              <span>Thời gian:</span>{" "}
                              <strong>
                                {form.GIO_BAT_DAU} - {form.GIO_KET_THUC}
                              </strong>
                            </p>
                            <div className="total-price">
                              <span>Tạm tính:</span>
                              <strong>
                                {formatCurrency(selectedService?.GIA_DICH_VU)}
                              </strong>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {step === 3 && (
                    <motion.div
                      key="step3"
                      variants={stepVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="spa-panel"
                    >
                      <div
                        className="spa-panel__head"
                        style={{ textAlign: "center" }}
                      >
                        <h2>Kiểm Tra & Xác Nhận Đặt Lịch</h2>
                        <p
                          style={{
                            color: "#666",
                            marginTop: "10px",
                            fontSize: "1.1rem",
                          }}
                        >
                          Vui lòng kiểm tra lại thông tin bên dưới trước khi
                          hoàn tất đặt lịch.
                        </p>
                      </div>
                      <div
                        className="spa-ticket-confirmation"
                        style={{
                          background: "#fff",
                          borderRadius: "16px",
                          boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
                          maxWidth: "800px",
                          margin: "30px auto 0",
                          overflow: "hidden",
                          border: "1px solid #f0f0f0",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            backgroundColor: "#fafafa",
                            borderBottom: "1px dashed #e0e0e0",
                          }}
                        >
                          <div
                            style={{ flex: "1 1 250px", minHeight: "200px" }}
                          >
                            <img
                              src={getImageSrc(selectedService?.HINH_ANH_URL)}
                              alt="Dịch vụ"
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                              }}
                            />
                          </div>
                          <div style={{ flex: "2 1 300px", padding: "30px" }}>
                            <h3
                              style={{
                                fontSize: "1.5rem",
                                color: "#333",
                                marginBottom: "15px",
                                borderBottom: "2px solid #ff4d4f",
                                display: "inline-block",
                                paddingBottom: "5px",
                              }}
                            >
                              {selectedService?.TEN_DICH_VU}
                            </h3>
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: "1fr 1fr",
                                gap: "15px",
                                fontSize: "1.1rem",
                              }}
                            >
                              <p
                                style={{
                                  display: "flex",
                                  alignItems: "flex-start",
                                  flexDirection: "column",
                                }}
                              >
                                <span
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    fontWeight: "bold",
                                  }}
                                >
                                  <IconCalendar /> Ngày hẹn:
                                </span>
                                <span
                                  style={{ color: "#555", marginTop: "4px" }}
                                >
                                  {formatDisplayDate(form.NGAY_HEN)}
                                </span>
                              </p>
                              <p
                                style={{
                                  display: "flex",
                                  alignItems: "flex-start",
                                  flexDirection: "column",
                                }}
                              >
                                <span
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    fontWeight: "bold",
                                  }}
                                >
                                  <IconClock /> Thời gian:
                                </span>
                                <span
                                  style={{ color: "#555", marginTop: "4px" }}
                                >
                                  {form.GIO_BAT_DAU} - {form.GIO_KET_THUC}
                                </span>
                              </p>
                              <p
                                style={{
                                  display: "flex",
                                  alignItems: "flex-start",
                                  flexDirection: "column",
                                  gridColumn: "span 2",
                                }}
                              >
                                <span
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    fontWeight: "bold",
                                  }}
                                >
                                  <IconMoney /> Thành tiền:
                                </span>
                                <span
                                  style={{
                                    color: "#e86e56",
                                    fontWeight: "bold",
                                    fontSize: "1.2rem",
                                    marginTop: "4px",
                                  }}
                                >
                                  {formatCurrency(selectedService?.GIA_DICH_VU)}
                                </span>
                              </p>
                            </div>
                          </div>
                        </div>

                        <div style={{ padding: "30px" }}>
                          <h4
                            style={{
                              color: "#888",
                              textTransform: "uppercase",
                              letterSpacing: "1px",
                              marginBottom: "20px",
                              fontSize: "0.9rem",
                            }}
                          >
                            Thông tin liên hệ của bạn
                          </h4>
                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns: "1fr 1fr",
                              gap: "20px",
                              fontSize: "1.05rem",
                            }}
                          >
                            <div
                              style={{
                                backgroundColor: "#f9f9f9",
                                padding: "15px",
                                borderRadius: "8px",
                              }}
                            >
                              <p style={{ margin: 0, color: "#666" }}>
                                Họ và tên
                              </p>
                              <p
                                style={{
                                  margin: "5px 0 0",
                                  fontWeight: "bold",
                                  color: "#333",
                                }}
                              >
                                {form.HO_TEN}
                              </p>
                            </div>
                            <div
                              style={{
                                backgroundColor: "#f9f9f9",
                                padding: "15px",
                                borderRadius: "8px",
                              }}
                            >
                              <p style={{ margin: 0, color: "#666" }}>
                                Số điện thoại
                              </p>
                              <p
                                style={{
                                  margin: "5px 0 0",
                                  fontWeight: "bold",
                                  color: "#333",
                                }}
                              >
                                {form.SO_DIEN_THOAI}
                              </p>
                            </div>
                            <div
                              style={{
                                backgroundColor: "#f9f9f9",
                                padding: "15px",
                                borderRadius: "8px",
                              }}
                            >
                              <p style={{ margin: 0, color: "#666" }}>Email</p>
                              <p
                                style={{
                                  margin: "5px 0 0",
                                  fontWeight: "bold",
                                  color: "#333",
                                }}
                              >
                                {form.EMAIL || (
                                  <span
                                    style={{
                                      fontStyle: "italic",
                                      color: "#999",
                                    }}
                                  >
                                    Không cung cấp
                                  </span>
                                )}
                              </p>
                            </div>
                            <div
                              style={{
                                backgroundColor: "#f9f9f9",
                                padding: "15px",
                                borderRadius: "8px",
                              }}
                            >
                              <p style={{ margin: 0, color: "#666" }}>
                                Ghi chú / Yêu cầu
                              </p>
                              <p
                                style={{
                                  margin: "5px 0 0",
                                  fontWeight: "bold",
                                  color: "#333",
                                }}
                              >
                                {form.GHI_CHU || (
                                  <span
                                    style={{
                                      fontStyle: "italic",
                                      color: "#999",
                                    }}
                                  >
                                    Không có
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* CẬP NHẬT: THÊM NÚT THANH TOÁN MOMO Ở BƯỚC 3 */}
                      <div
                        className="spa-actions center mt-4"
                        style={{
                          display: "flex",
                          justifyContent: "center",
                          gap: "15px",
                          marginTop: "40px",
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          type="button"
                          className="spa-btn spa-btn--ghost"
                          onClick={() => setStep(2)}
                          disabled={submitting || isPaying}
                        >
                          ← Quay lại sửa
                        </button>

                        <button
                          type="button"
                          className="spa-btn spa-btn--primary"
                          onClick={() => submitBooking(false)}
                          disabled={submitting || isPaying}
                          style={{ padding: "15px 25px", fontSize: "1.1rem" }}
                        >
                          {submitting && !isPaying
                            ? "Đang xử lý..."
                            : "Xác nhận (Thanh toán tại Spa)"}
                        </button>

                        <button
                          type="button"
                          className="spa-btn spa-btn--primary"
                          onClick={() => submitBooking(true)}
                          disabled={submitting || isPaying}
                          style={{
                            padding: "15px 25px",
                            fontSize: "1.1rem",
                            backgroundColor: "#a50064",
                            borderColor: "#a50064",
                            boxShadow: "0 4px 15px rgba(165, 0, 100, 0.3)",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <IconCreditCard />
                          {isPaying
                            ? "Đang kết nối MoMo..."
                            : `Thanh toán cọc MoMo (${formatCurrency(DEPOSIT_AMOUNT)})`}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {/* FLOW LỊCH SỬ */}
              {viewMode === "history" && (
                <motion.div
                  key="historyFlow"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="spa-panel"
                >
                  <div className="spa-panel__head">
                    <h2>Lịch Sử Đặt Lịch Của Bạn</h2>
                    <p style={{ color: "#666", marginTop: "5px" }}>
                      Quản lý và theo dõi các dịch vụ bạn đã đặt.
                    </p>
                  </div>

                  <div
                    className="spa-history-list"
                    style={{ maxWidth: "800px", margin: "0 auto" }}
                  >
                    {historyList.length === 0 ? (
                      <div
                        className="spa-empty"
                        style={{
                          textAlign: "center",
                          padding: "50px",
                          background: "#f9f9f9",
                          borderRadius: "12px",
                          border: "1px dashed #ccc",
                        }}
                      >
                        <h3 style={{ color: "#888", marginBottom: "15px" }}>
                          Chưa có lịch hẹn nào
                        </h3>
                        <p style={{ color: "#666" }}>
                          Bạn hãy đặt lịch để trải nghiệm dịch vụ của Spa nhé.
                        </p>
                        <button
                          className="spa-btn spa-btn--primary mt-4"
                          onClick={() => setViewMode("booking")}
                        >
                          Đặt lịch ngay
                        </button>
                      </div>
                    ) : (
                      historyList.map((item) => {
                        const statusColor = getStatusColor(item.TRANG_THAI);
                        return (
                          <div
                            key={item.ID}
                            className="spa-history-card"
                            style={{
                              background: "#fff",
                              border: "1px solid #eee",
                              padding: "20px",
                              marginBottom: "20px",
                              borderRadius: "12px",
                              display: "flex",
                              flexDirection: "column",
                              boxShadow: "0 4px 12px rgba(0,0,0,0.03)",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                gap: "20px",
                                alignItems: "center",
                                width: "100%",
                              }}
                            >
                              <img
                                src={getImageSrc(item.HINH_ANH_URL)}
                                alt={item.DICH_VU_NAME}
                                style={{
                                  width: "90px",
                                  height: "90px",
                                  borderRadius: "8px",
                                  objectFit: "cover",
                                }}
                              />
                              <div className="history-info" style={{ flex: 1 }}>
                                <h4
                                  style={{
                                    margin: "0 0 10px 0",
                                    color: "#333",
                                    fontSize: "1.25rem",
                                  }}
                                >
                                  {item.DICH_VU_NAME}
                                </h4>
                                <div
                                  style={{
                                    display: "flex",
                                    flexWrap: "wrap",
                                    gap: "20px",
                                    color: "#555",
                                    fontSize: "1rem",
                                  }}
                                >
                                  <span
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "6px",
                                    }}
                                  >
                                    <IconCalendar />{" "}
                                    <strong style={{ color: "#333" }}>
                                      {formatDisplayDate(item.NGAY_HEN)}
                                    </strong>
                                  </span>
                                  <span
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "6px",
                                    }}
                                  >
                                    <IconClock />{" "}
                                    <strong style={{ color: "#333" }}>
                                      {item.GIO_BAT_DAU} - {item.GIO_KET_THUC}
                                    </strong>
                                  </span>
                                  <span
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "6px",
                                      color: "#e86e56",
                                      fontWeight: "bold",
                                    }}
                                  >
                                    <IconMoney />{" "}
                                    {formatCurrency(item.GIA_TIEN)}
                                  </span>
                                </div>
                              </div>
                              <div className="history-status">
                                <span
                                  style={{
                                    display: "inline-block",
                                    padding: "8px 16px",
                                    borderRadius: "30px",
                                    fontSize: "0.9rem",
                                    fontWeight: "bold",
                                    backgroundColor: statusColor.bg,
                                    color: statusColor.text,
                                  }}
                                >
                                  {translateStatus(item.TRANG_THAI)}
                                </span>
                              </div>
                            </div>

                            {/* CẬP NHẬT: HIỂN THỊ NÚT THANH TOÁN CỌC KHI ĐƠN CHƯA ĐƯỢC XÁC NHẬN */}
                            {item.TRANG_THAI === "PENDING" && (
                              <div
                                style={{
                                  width: "100%",
                                  marginTop: "15px",
                                  paddingTop: "15px",
                                  borderTop: "1px dashed #eee",
                                  display: "flex",
                                  justifyContent: "flex-end",
                                }}
                              >
                                <button
                                  className="spa-btn spa-btn--primary"
                                  style={{
                                    backgroundColor: "#a50064",
                                    borderColor: "#a50064",
                                    padding: "8px 20px",
                                    fontSize: "0.95rem",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                  }}
                                  onClick={() => handlePayment(item.ID)}
                                  disabled={isPaying}
                                >
                                  <IconCreditCard /> Thanh toán cọc ngay (
                                  {formatCurrency(DEPOSIT_AMOUNT)})
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              )}

              {/* FLOW TRA CỨU */}
              {viewMode === "lookup" && (
                <motion.div
                  key="lookupFlow"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="spa-panel"
                >
                  <div className="spa-panel__head">
                    <h2>Tra Cứu Lịch Hẹn</h2>
                    <p style={{ color: "#666", marginTop: "5px" }}>
                      Tra cứu thông tin lịch hẹn của bạn bằng Số Điện Thoại.
                    </p>
                  </div>

                  <div style={{ maxWidth: "600px", margin: "0 auto 40px" }}>
                    <div style={{ display: "flex", gap: "10px" }}>
                      <input
                        type="tel"
                        placeholder="Nhập số điện thoại của bạn..."
                        className="spa-search-input"
                        style={{ flex: 1, padding: "12px 20px" }}
                        value={lookupPhone}
                        onChange={(e) => setLookupPhone(e.target.value)}
                        onKeyDown={(e) =>
                          e.key === "Enter" && handleLookupPhone()
                        }
                      />
                      <button
                        className="spa-btn spa-btn--primary"
                        onClick={handleLookupPhone}
                        disabled={isLookingUp}
                        style={{ padding: "0 25px" }}
                      >
                        {isLookingUp ? "Đang tìm..." : "Tra cứu"}
                      </button>
                    </div>
                  </div>

                  {hasSearched && !isLookingUp && (
                    <div
                      className="spa-history-list"
                      style={{ maxWidth: "800px", margin: "0 auto" }}
                    >
                      {lookupResults.length === 0 ? (
                        <div
                          className="spa-empty"
                          style={{
                            textAlign: "center",
                            padding: "40px",
                            background: "#fff5f5",
                            borderRadius: "12px",
                            border: "1px dashed #ffccc7",
                            color: "#d93025",
                          }}
                        >
                          <p>
                            Không tìm thấy lịch hẹn nào với số điện thoại{" "}
                            <b>{lookupPhone}</b>.
                          </p>
                        </div>
                      ) : (
                        <>
                          <div
                            style={{
                              marginBottom: "20px",
                              padding: "15px 20px",
                              backgroundColor: "#e6f7ff",
                              borderLeft: "4px solid #1890ff",
                              borderRadius: "4px",
                            }}
                          >
                            <h3 style={{ margin: 0, color: "#0050b3" }}>
                              Khách hàng: {lookupCustomerName}
                            </h3>
                            <p style={{ margin: "5px 0 0 0", color: "#555" }}>
                              Đã tìm thấy <b>{lookupResults.length}</b> lịch hẹn
                            </p>
                          </div>

                          {lookupResults.map((item) => {
                            const statusColor = getStatusColor(item.TRANG_THAI);
                            return (
                              <div
                                key={item.ID}
                                className="spa-history-card"
                                style={{
                                  background: "#fff",
                                  border: "1px solid #eee",
                                  padding: "20px",
                                  marginBottom: "20px",
                                  borderRadius: "12px",
                                  display: "flex",
                                  flexDirection: "column",
                                  boxShadow: "0 4px 12px rgba(0,0,0,0.03)",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    gap: "20px",
                                    alignItems: "center",
                                    width: "100%",
                                  }}
                                >
                                  <img
                                    src={getImageSrc(item.HINH_ANH_URL)}
                                    alt={item.DICH_VU_NAME}
                                    style={{
                                      width: "90px",
                                      height: "90px",
                                      borderRadius: "8px",
                                      objectFit: "cover",
                                    }}
                                  />
                                  <div
                                    className="history-info"
                                    style={{ flex: 1 }}
                                  >
                                    <h4
                                      style={{
                                        margin: "0 0 10px 0",
                                        color: "#333",
                                        fontSize: "1.25rem",
                                      }}
                                    >
                                      {item.DICH_VU_NAME}
                                    </h4>
                                    <div
                                      style={{
                                        display: "flex",
                                        flexWrap: "wrap",
                                        gap: "20px",
                                        color: "#555",
                                        fontSize: "1rem",
                                      }}
                                    >
                                      <span
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "6px",
                                        }}
                                      >
                                        <IconCalendar />{" "}
                                        <strong style={{ color: "#333" }}>
                                          {formatDisplayDate(item.NGAY_HEN)}
                                        </strong>
                                      </span>
                                      <span
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "6px",
                                        }}
                                      >
                                        <IconClock />{" "}
                                        <strong style={{ color: "#333" }}>
                                          {item.GIO_BAT_DAU} -{" "}
                                          {item.GIO_KET_THUC}
                                        </strong>
                                      </span>
                                      <span
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "6px",
                                          color: "#e86e56",
                                          fontWeight: "bold",
                                        }}
                                      >
                                        <IconMoney />{" "}
                                        {formatCurrency(item.GIA_TIEN)}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="history-status">
                                    <span
                                      style={{
                                        display: "inline-block",
                                        padding: "8px 16px",
                                        borderRadius: "30px",
                                        fontSize: "0.9rem",
                                        fontWeight: "bold",
                                        backgroundColor: statusColor.bg,
                                        color: statusColor.text,
                                      }}
                                    >
                                      {translateStatus(item.TRANG_THAI)}
                                    </span>
                                  </div>
                                </div>

                                {/* CẬP NHẬT: HIỂN THỊ NÚT THANH TOÁN CỌC Ở MÀN TRA CỨU */}
                                {item.TRANG_THAI === "PENDING" && (
                                  <div
                                    style={{
                                      width: "100%",
                                      marginTop: "15px",
                                      paddingTop: "15px",
                                      borderTop: "1px dashed #eee",
                                      display: "flex",
                                      justifyContent: "flex-end",
                                    }}
                                  >
                                    <button
                                      className="spa-btn spa-btn--primary"
                                      style={{
                                        backgroundColor: "#a50064",
                                        borderColor: "#a50064",
                                        padding: "8px 20px",
                                        fontSize: "0.95rem",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "6px",
                                      }}
                                      onClick={() => handlePayment(item.ID)}
                                      disabled={isPaying}
                                    >
                                      <IconCreditCard /> Thanh toán cọc ngay (
                                      {formatCurrency(DEPOSIT_AMOUNT)})
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </main>
    </>
  );
}
