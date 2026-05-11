"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion"; // Thêm Framer Motion
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import "./su-kien.css";

const API_URL = "http://localhost:3000";

type SuKien = {
  ID: number;
  TEN_SU_KIEN: string;
  MO_TA_NGAN?: string | null;
  NOI_DUNG?: string | null;
  ANH_SU_KIEN?: string | null;
  THOI_GIAN_BAT_DAU: string | Date;
  THOI_GIAN_KET_THUC: string | Date;
  DIA_DIEM?: string | null;
};

const fallbackEvents: SuKien[] = [
  {
    ID: 1,
    TEN_SU_KIEN: "Dạ tiệc tái tạo & hoa sen độc quyền",
    MO_TA_NGAN:
      "Trải nghiệm đêm thư giãn cao cấp với không gian hoa sen, liệu trình tái tạo và ưu đãi đặc biệt.",
    NOI_DUNG: "",
    ANH_SU_KIEN:
      "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?q=80&w=1200&auto=format&fit=crop",
    THOI_GIAN_BAT_DAU: "2026-04-15T18:00:00",
    THOI_GIAN_KET_THUC: "2026-04-15T21:00:00",
    DIA_DIEM: "SpaNew Flagship, Đà Nẵng",
  },
  {
    ID: 2,
    TEN_SU_KIEN: "Ngày hội chăm sóc da chuyên sâu",
    MO_TA_NGAN:
      "Cập nhật xu hướng chăm sóc da hiện đại cùng chuyên viên và nhận tư vấn cá nhân hóa.",
    NOI_DUNG: "",
    ANH_SU_KIEN:
      "https://images.unsplash.com/photo-1515377905703-c4788e51af15?q=80&w=1200&auto=format&fit=crop",
    THOI_GIAN_BAT_DAU: "2026-05-10T09:00:00",
    THOI_GIAN_KET_THUC: "2026-05-10T12:00:00",
    DIA_DIEM: "SpaNew Wellness Center",
  },
  {
    ID: 3,
    TEN_SU_KIEN: "Workshop thư giãn & tái tạo năng lượng",
    MO_TA_NGAN:
      "Buổi workshop chia sẻ bí quyết cân bằng cơ thể, giảm stress và chăm sóc tinh thần.",
    NOI_DUNG: "",
    ANH_SU_KIEN:
      "https://images.unsplash.com/photo-1507652313519-d4e9174996dd?q=80&w=1200&auto=format&fit=crop",
    THOI_GIAN_BAT_DAU: "2024-06-20T14:00:00",
    THOI_GIAN_KET_THUC: "2024-06-20T17:00:00",
    DIA_DIEM: "SpaNew Garden Lounge",
  },
];

function normalizeList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    Array.isArray((payload as { data?: unknown[] }).data)
  ) {
    return (payload as { data: T[] }).data;
  }
  return [];
}

function getImageSrc(path?: string | null) {
  if (!path) return "";
  const trimmed = String(path).trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://"))
    return trimmed;
  if (trimmed.startsWith("/")) return `${API_URL}${trimmed}`;
  return `${API_URL}/${trimmed}`;
}

// Format lấy Ngày và Tháng riêng để làm tờ lịch nổi
function getCalendarDate(date: string | Date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return { day: "--", month: "---" };
  return {
    day: d.getDate().toString().padStart(2, "0"),
    month: `Thg ${d.getMonth() + 1}`,
  };
}

function formatTime(date: string | Date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "--:--";
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function getShortDescription(item?: SuKien | null) {
  const desc =
    item?.MO_TA_NGAN ||
    item?.NOI_DUNG ||
    "Sự kiện nổi bật với không gian thư giãn và trải nghiệm cao cấp.";
  return desc.normalize("NFC"); // Fix lỗi Unicode
}

function isUpcoming(date: string | Date) {
  return new Date(date).getTime() >= Date.now();
}

// Cấu hình Animation
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};
const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" as const },
  },
};

export default function SuKienPage() {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<SuKien[]>([]);
  const [activeFilter, setActiveFilter] = useState<"all" | "upcoming" | "past">(
    "all",
  );

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(
          `${API_URL}/su-kien/paginate?page=1&limit=1000`,
        );
        let eventData: SuKien[] = [];

        if (res.ok) {
          eventData = normalizeList<SuKien>(await res.json()).filter(
            (item) =>
              item && item.ID && item.TEN_SU_KIEN && item.THOI_GIAN_BAT_DAU,
          );
        }

        if (!eventData.length) eventData = fallbackEvents;

        eventData.sort(
          (a, b) =>
            new Date(a.THOI_GIAN_BAT_DAU).getTime() -
            new Date(b.THOI_GIAN_BAT_DAU).getTime(),
        );
        setEvents(eventData);
      } catch (error) {
        console.error("Lỗi tải trang sự kiện:", error);
        setEvents(fallbackEvents);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredEvents = useMemo(() => {
    if (activeFilter === "upcoming")
      return events.filter((item) => isUpcoming(item.THOI_GIAN_BAT_DAU));
    if (activeFilter === "past")
      return events.filter((item) => !isUpcoming(item.THOI_GIAN_BAT_DAU));
    return events;
  }, [events, activeFilter]);

  const activeFilterLabel = useMemo(() => {
    if (activeFilter === "upcoming") return "Sự kiện sắp diễn ra";
    if (activeFilter === "past") return "Sự kiện đã diễn ra";
    return "Tất cả sự kiện";
  }, [activeFilter]);

  const activeFilterDescription = useMemo(() => {
    if (activeFilter === "upcoming")
      return "Đừng bỏ lỡ những sự kiện đặc biệt sắp tới để tận hưởng các ưu đãi và liệu trình mới nhất.";
    if (activeFilter === "past")
      return "Nhìn lại những khoảnh khắc đẹp và các sự kiện nổi bật mà SpaNew đã tổ chức.";
    return "Khám phá các sự kiện, workshop làm đẹp và chương trình ưu đãi đặc biệt tại SpaNew.";
  }, [activeFilter]);

  return (
    <>
      <Header hasTopbar={false} />

      <main className="spa-event-page">
        {/* Banner Hero */}
        <section className="spa-event-hero">
          <div className="spa-event-hero__overlay">
            <motion.div
              className="spa-container spa-event-hero__content"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <h1>Sự Kiện & Tin Tức</h1>
              <div className="spa-event-breadcrumb">
                <Link href="/">Trang Chủ</Link>
                <span className="separator"></span>
                <span>Sự Kiện</span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Heading & Filter */}
        <section className="spa-event-list">
          <div className="spa-container">
            <motion.div
              className="spa-section-head"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <span className="spa-section-label">Hoạt động nổi bật</span>
              <h2>Không Gian Trải Nghiệm & Kết Nối</h2>
            </motion.div>

            {/* Tabs filter (Dùng framer-motion layoutId giống trang Dịch Vụ) */}
            <div className="spa-event-filter-wrapper">
              <div className="spa-event-tabs">
                {loading ? (
                  <div className="spa-event-loading">Đang tải bộ lọc...</div>
                ) : (
                  [
                    { id: "all", label: "Tất cả sự kiện" },
                    { id: "upcoming", label: "Sắp diễn ra" },
                    { id: "past", label: "Đã diễn ra" },
                  ].map((tab) => {
                    const isActive = activeFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        className={`spa-event-tab ${isActive ? "active" : ""}`}
                        onClick={() => setActiveFilter(tab.id as any)}
                      >
                        {tab.label}
                        {isActive && (
                          <motion.div
                            layoutId="activeEventTab"
                            className="active-indicator"
                          />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Lời tựa Note có hiệu ứng mờ dần khi đổi tab */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeFilter}
                className="spa-event-category-note"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                <h3>{activeFilterLabel}</h3>
                <p>{activeFilterDescription}</p>
              </motion.div>
            </AnimatePresence>

            {/* Grid danh sách sự kiện */}
            <motion.div
              className="spa-event-grid"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              key={activeFilter}
            >
              {loading ? (
                <div className="spa-event-loading">
                  Đang tải dữ liệu sự kiện...
                </div>
              ) : filteredEvents.length ? (
                filteredEvents.map((event) => {
                  const imageSrc = getImageSrc(event.ANH_SU_KIEN);
                  const upcoming = isUpcoming(event.THOI_GIAN_BAT_DAU);
                  const calDate = getCalendarDate(event.THOI_GIAN_BAT_DAU);

                  return (
                    <motion.article
                      key={event.ID}
                      variants={cardVariants}
                      className="spa-event-card"
                    >
                      <div className="spa-event-card__imageWrap">
                        {imageSrc ? (
                          <img
                            src={imageSrc}
                            alt={event.TEN_SU_KIEN}
                            loading="lazy"
                          />
                        ) : (
                          <div className="spa-event-card__placeholder">
                            Spa Event
                          </div>
                        )}

                        {/* Tờ lịch nổi trên ảnh */}
                        <div className="spa-event-card__calendar">
                          <span className="day">{calDate.day}</span>
                          <span className="month">{calDate.month}</span>
                        </div>
                      </div>

                      <div className="spa-event-card__content">
                        <span
                          className={`status-badge ${upcoming ? "upcoming" : "past"}`}
                        >
                          {upcoming ? "Sắp diễn ra" : "Đã diễn ra"}
                        </span>

                        <h3>
                          {event.TEN_SU_KIEN
                            ? event.TEN_SU_KIEN.normalize("NFC")
                            : ""}
                        </h3>
                        <p className="description-truncate">
                          {getShortDescription(event)}
                        </p>

                        <div className="spa-event-card__meta">
                          <div className="meta-item">
                            <span className="icon">🕒</span>
                            <span>
                              {formatTime(event.THOI_GIAN_BAT_DAU)} -{" "}
                              {formatTime(event.THOI_GIAN_KET_THUC)}
                            </span>
                          </div>
                          <div className="meta-item">
                            <span className="icon">📍</span>
                            <span>{event.DIA_DIEM || "SpaNew Center"}</span>
                          </div>
                        </div>

                        <Link
                          href="/dat-lich"
                          className={`spa-event-card__btn ${!upcoming ? "disabled" : ""}`}
                        >
                          {upcoming ? "Đăng Ký Tham Gia" : "Xem Lại Chi Tiết"}
                        </Link>
                      </div>
                    </motion.article>
                  );
                })
              ) : (
                <div className="spa-event-empty">
                  Hiện tại không có sự kiện nào trong mục này.
                </div>
              )}
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
