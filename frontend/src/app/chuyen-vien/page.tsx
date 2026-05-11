"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion"; // Thêm thư viện hiệu ứng
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import "./chuyen-vien.css";

const API_URL = "http://localhost:3000";

type NhanVien = {
  ID: number;
  MA_NHAN_VIEN?: string;
  HO_TEN: string;
  SO_DIEN_THOAI?: string | null;
  EMAIL?: string | null;
  HINH_ANH?: string | null;
  GIOI_TINH?: boolean | null;
  DANG_HOAT_DONG?: boolean;
};

// ... (Giữ nguyên mảng fallbackSpecialists và các hàm helper như normalizeList, getImageSrc, getGenderLabel, getSpecialistRole)
const fallbackSpecialists: NhanVien[] = [
  {
    ID: 1,
    HO_TEN: "Nguyễn Thị Lan",
    SO_DIEN_THOAI: "0901 234 567",
    EMAIL: "lan@spaasp.vn",
    GIOI_TINH: false,
    HINH_ANH:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=1200&auto=format&fit=crop",
  },
  {
    ID: 2,
    HO_TEN: "Trần Mỹ Hạnh",
    SO_DIEN_THOAI: "0902 456 789",
    EMAIL: "hanh@spaasp.vn",
    GIOI_TINH: false,
    HINH_ANH:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=1200&auto=format&fit=crop",
  },
  {
    ID: 3,
    HO_TEN: "Lê Minh Khoa",
    SO_DIEN_THOAI: "0903 888 999",
    EMAIL: "khoa@spaasp.vn",
    GIOI_TINH: true,
    HINH_ANH:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=1200&auto=format&fit=crop",
  },
  {
    ID: 4,
    HO_TEN: "Phạm Ngọc Diễm",
    SO_DIEN_THOAI: "0904 222 333",
    EMAIL: "diem@spaasp.vn",
    GIOI_TINH: false,
    HINH_ANH:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=1200&auto=format&fit=crop",
  },
  // Thêm 2 mẫu fallback để Grid trông đầy đặn
  {
    ID: 5,
    HO_TEN: "Vũ Bảo Trâm",
    SO_DIEN_THOAI: "0905 111 222",
    EMAIL: "tram@spaasp.vn",
    GIOI_TINH: false,
    HINH_ANH:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=1200&auto=format&fit=crop",
  },
  {
    ID: 6,
    HO_TEN: "Đinh Thái Sơn",
    SO_DIEN_THOAI: "0906 555 666",
    EMAIL: "son@spaasp.vn",
    GIOI_TINH: true,
    HINH_ANH:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=1200&auto=format&fit=crop",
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

function getGenderLabel(value?: boolean | null) {
  if (value === true) return "Nam";
  if (value === false) return "Nữ";
  return "Chuyên viên";
}

function getSpecialistRole(value?: boolean | null) {
  if (value === true) return "Chuyên viên trị liệu";
  if (value === false) return "Chuyên viên chăm sóc da";
  return "Chuyên viên Spa";
}

// Cấu hình Animation
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: "easeOut" as const },
  },
};

export default function ChuyenVienPage() {
  const [loading, setLoading] = useState(true);
  const [specialists, setSpecialists] = useState<NhanVien[]>([]);
  const [keyword, setKeyword] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(
          `${API_URL}/nhan-vien/paginate?page=1&limit=1000`,
        );
        let data: NhanVien[] = [];

        if (res.ok) {
          const json = await res.json();
          data = normalizeList<NhanVien>(json).filter(
            (item) =>
              item && item.ID && item.HO_TEN && item.DANG_HOAT_DONG !== false,
          );
        }

        if (!data.length) data = fallbackSpecialists;
        setSpecialists(data);
      } catch (error) {
        console.error("Lỗi tải trang chuyên viên:", error);
        setSpecialists(fallbackSpecialists);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredSpecialists = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return specialists;

    return specialists.filter((item) => {
      const hoTen = item.HO_TEN?.toLowerCase() || "";
      const maNhanVien = item.MA_NHAN_VIEN?.toLowerCase() || "";
      const sdt = item.SO_DIEN_THOAI?.toLowerCase() || "";
      const email = item.EMAIL?.toLowerCase() || "";

      return (
        hoTen.includes(q) ||
        maNhanVien.includes(q) ||
        sdt.includes(q) ||
        email.includes(q)
      );
    });
  }, [specialists, keyword]);

  return (
    <>
      <Header hasTopbar={false} />

      <main className="spa-specialist-page">
        {/* Banner Hero */}
        <section className="spa-specialist-hero">
          <div className="spa-specialist-hero__overlay">
            <motion.div
              className="spa-container spa-specialist-hero__content"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <h1>Đội Ngũ Chuyên Viên</h1>
              <div className="spa-specialist-breadcrumb">
                <Link href="/">Trang Chủ</Link>
                <span className="separator"></span>
                <span>Chuyên Viên</span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Heading & Search */}
        <section className="spa-specialist-list">
          <div className="spa-container">
            <motion.div
              className="spa-section-head"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <span className="spa-section-label">Bàn tay nghệ nhân</span>
              <h2>Gặp Gỡ Đội Ngũ Của Chúng Tôi</h2>
              <p>
                Những chuyên viên tận tâm, giàu kinh nghiệm và được đào tạo bài
                bản nhất. Họ chính là những người sẽ trực tiếp mang lại sự thư
                giãn tuyệt đối cho bạn.
              </p>
            </motion.div>

            {/* Thanh tìm kiếm */}
            <motion.div
              className="spa-specialist-toolbar"
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
            >
              <div className="search-input-wrapper">
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  placeholder="Tìm theo tên, mã NV hoặc SĐT..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  className="spa-specialist-search"
                />
              </div>
            </motion.div>

            {/* Lưới chuyên viên */}
            <motion.div
              className="spa-specialist-grid"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              <AnimatePresence>
                {loading ? (
                  <div className="spa-specialist-message">
                    Đang tải danh sách chuyên viên...
                  </div>
                ) : filteredSpecialists.length ? (
                  filteredSpecialists.map((item) => {
                    const imageSrc = getImageSrc(item.HINH_ANH);

                    return (
                      <motion.article
                        key={item.ID}
                        variants={cardVariants}
                        layout // Giúp thẻ trượt mượt mà khi tìm kiếm/filter
                        className="spa-specialist-card"
                      >
                        <div className="spa-specialist-card__imageWrap">
                          {imageSrc ? (
                            <img
                              src={imageSrc}
                              alt={item.HO_TEN}
                              loading="lazy"
                            />
                          ) : (
                            <div className="spa-specialist-card__placeholder">
                              {item.HO_TEN.charAt(0)}
                            </div>
                          )}
                          <span className="spa-specialist-card__badge">
                            {getGenderLabel(item.GIOI_TINH)}
                          </span>
                        </div>

                        <div className="spa-specialist-card__content">
                          <h4>{getSpecialistRole(item.GIOI_TINH)}</h4>
                          <h3>
                            {item.HO_TEN ? item.HO_TEN.normalize("NFC") : ""}
                          </h3>
                          <p>
                            Chuyên viên tận tâm với phong cách phục vụ chuyên
                            nghiệp, mang đến trải nghiệm thư giãn và chăm sóc
                            sắc đẹp chỉn chu.
                          </p>

                          <div className="spa-specialist-card__meta">
                            <div className="meta-item">
                              <span className="meta-label">Mã NV:</span>
                              <span className="meta-value">
                                {item.MA_NHAN_VIEN || "Đang cập nhật"}
                              </span>
                            </div>
                            <div className="meta-item">
                              <span className="meta-label">SĐT:</span>
                              <span className="meta-value">
                                {item.SO_DIEN_THOAI || "Đang cập nhật"}
                              </span>
                            </div>
                          </div>

                          <div className="spa-specialist-card__actions">
                            <Link
                              href={`/dat-lich?staffId=${item.ID}`}
                              className="spa-specialist-card__btn"
                            >
                              Đặt Lịch Ngay
                            </Link>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })
                ) : (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="spa-specialist-message empty"
                  >
                    Không tìm thấy chuyên viên nào phù hợp với từ khóa của bạn.
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
