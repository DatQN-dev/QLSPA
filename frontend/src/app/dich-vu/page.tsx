"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion"; // Thêm thư viện hiệu ứng
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import "./dich-vu.css";

const API_URL = "http://localhost:3000";

// ... (Giữ nguyên các type LoaiDichVu, DichVu)
type LoaiDichVu = {
  ID: number;
  TEN_LOAI_DICH_VU?: string;
  TEN_LOAI?: string;
  TEN_DANH_MUC?: string;
  MO_TA?: string | null;
  GHI_CHU?: string | null;
};

type DichVu = {
  ID: number;
  MA_DICH_VU?: string;
  TEN_DICH_VU: string;
  MO_TA?: string | null;
  GHI_CHU?: string | null;
  GIA_DICH_VU?: number;
  THOI_LUONG_PHUT?: number;
  DANG_HOAT_DONG?: boolean;
  LOAI_DICH_VU_ID: number;
  HINH_ANH_URL?: string | null;
  LOAI_DICH_VU?: LoaiDichVu;
};

// ... (Giữ nguyên mảng fallbackCategories, fallbackServices và các hàm helper như normalizeList, formatCurrency, formatDuration, getCategoryName, getServiceDescription, getImageSrc)
const fallbackCategories: LoaiDichVu[] = [
  {
    ID: 1,
    TEN_LOAI_DICH_VU: "Chăm sóc da mặt",
    GHI_CHU:
      "Liệu trình chăm sóc giúp làn da sạch sâu, mềm mại và tươi sáng hơn.",
  },
  {
    ID: 2,
    TEN_LOAI_DICH_VU: "Massage cơ thể",
    GHI_CHU: "Giải tỏa căng thẳng, thư giãn cơ thể và tái tạo năng lượng.",
  },
  {
    ID: 3,
    TEN_LOAI_DICH_VU: "Triệt lông",
    GHI_CHU: "Giải pháp chăm sóc hiện đại giúp da mịn màng và tự tin hơn.",
  },
  {
    ID: 4,
    TEN_LOAI_DICH_VU: "Chăm sóc móng",
    GHI_CHU: "Làm đẹp móng tay, móng chân với phong cách tinh tế và hiện đại.",
  },
];

const fallbackServices: DichVu[] = [
  {
    ID: 1,
    TEN_DICH_VU: "Stone Therapy",
    GHI_CHU: "Liệu trình đá nóng giúp thư giãn sâu, giảm căng thẳng hiệu quả.",
    GIA_DICH_VU: 450000,
    THOI_LUONG_PHUT: 90,
    LOAI_DICH_VU_ID: 2,
    HINH_ANH_URL:
      "https://images.unsplash.com/photo-1515377905703-c4788e51af15?q=80&w=1200&auto=format&fit=crop",
  },
  {
    ID: 2,
    TEN_DICH_VU: "Aroma Therapy",
    GHI_CHU:
      "Kết hợp tinh dầu thiên nhiên giúp cơ thể dễ chịu và phục hồi năng lượng.",
    GIA_DICH_VU: 500000,
    THOI_LUONG_PHUT: 75,
    LOAI_DICH_VU_ID: 2,
    HINH_ANH_URL:
      "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?q=80&w=1200&auto=format&fit=crop",
  },
  {
    ID: 3,
    TEN_DICH_VU: "Facial Therapy",
    GHI_CHU:
      "Làm sạch sâu, cấp ẩm và hỗ trợ tái tạo làn da mềm mịn, sáng khỏe.",
    GIA_DICH_VU: 350000,
    THOI_LUONG_PHUT: 60,
    LOAI_DICH_VU_ID: 1,
    HINH_ANH_URL:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=1200&auto=format&fit=crop",
  },
  {
    ID: 4,
    TEN_DICH_VU: "Face Masking",
    GHI_CHU:
      "Liệu trình mặt nạ dưỡng chất giúp da thư giãn và cải thiện độ đàn hồi.",
    GIA_DICH_VU: 280000,
    THOI_LUONG_PHUT: 45,
    LOAI_DICH_VU_ID: 1,
    HINH_ANH_URL:
      "https://images.unsplash.com/photo-1604654894610-df63bc536371?q=80&w=1200&auto=format&fit=crop",
  },
  // Giả lập thêm dữ liệu để thấy rõ sức mạnh của Grid Layout
  {
    ID: 5,
    TEN_DICH_VU: "Gội đầu dưỡng sinh",
    GHI_CHU: "Thư giãn vùng đầu, đả thông kinh lạc và chăm sóc tóc mềm mượt.",
    GIA_DICH_VU: 199000,
    THOI_LUONG_PHUT: 60,
    LOAI_DICH_VU_ID: 2,
    HINH_ANH_URL:
      "https://images.unsplash.com/photo-1560750588-73207b1ef5b8?q=80&w=1200&auto=format&fit=crop",
  },
  {
    ID: 6,
    TEN_DICH_VU: "Điều trị mụn chuyên sâu",
    GHI_CHU: "Lấy nhân mụn chuẩn y khoa, chiếu ánh sáng sinh học phục hồi da.",
    GIA_DICH_VU: 450000,
    THOI_LUONG_PHUT: 90,
    LOAI_DICH_VU_ID: 1,
    HINH_ANH_URL:
      "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?q=80&w=1200&auto=format&fit=crop",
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

function formatCurrency(value?: number) {
  if (value === null || value === undefined) return "Liên hệ";
  return `${new Intl.NumberFormat("vi-VN").format(Number(value))} VNĐ`;
}

function formatDuration(value?: number) {
  if (!value) return "-- phút";
  return `${value} phút`;
}

function getCategoryName(category?: LoaiDichVu | null) {
  return (
    category?.TEN_LOAI_DICH_VU ||
    category?.TEN_LOAI ||
    category?.TEN_DANH_MUC ||
    "Loại dịch vụ"
  );
}

function getServiceDescription(service?: DichVu | null) {
  return (
    service?.MO_TA ||
    service?.GHI_CHU ||
    "Liệu trình chăm sóc và thư giãn phù hợp cho nhu cầu làm đẹp hiện đại."
  );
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

// Cấu hình Animation
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }, // Các thẻ xuất hiện lần lượt
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export default function DichVuPage() {
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<LoaiDichVu[]>([]);
  const [services, setServices] = useState<DichVu[]>([]);
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // ... (Giữ nguyên useEffect fetchData như cũ của bạn)
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cateRes, serviceRes] = await Promise.allSettled([
          fetch(`${API_URL}/loai-dich-vu`),
          fetch(`${API_URL}/dich-vu/paginate?page=1&limit=1000`),
        ]);

        let cateData: LoaiDichVu[] = [];
        let serviceData: DichVu[] = [];

        if (cateRes.status === "fulfilled" && cateRes.value.ok) {
          cateData = normalizeList<LoaiDichVu>(await cateRes.value.json());
        }

        if (serviceRes.status === "fulfilled" && serviceRes.value.ok) {
          serviceData = normalizeList<DichVu>(
            await serviceRes.value.json(),
          ).filter(
            (item) =>
              item &&
              item.ID &&
              item.LOAI_DICH_VU_ID &&
              item.DANG_HOAT_DONG !== false,
          );
        }

        if (!serviceData.length) serviceData = fallbackServices;
        if (!cateData.length) cateData = fallbackCategories;

        setCategories(cateData);
        setServices(serviceData);
        setActiveCategoryId(cateData[0]?.ID ?? null);
      } catch (error) {
        console.error("Lỗi tải trang dịch vụ:", error);
        setCategories(fallbackCategories);
        setServices(fallbackServices);
        setActiveCategoryId(fallbackCategories[0]?.ID ?? null);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredServices = useMemo(() => {
    if (searchQuery.trim()) {
      const lowerQuery = searchQuery.toLowerCase();
      return services.filter((item) =>
        item.TEN_DICH_VU.toLowerCase().includes(lowerQuery),
      );
    }
    if (!activeCategoryId) return services;
    return services.filter(
      (item) => Number(item.LOAI_DICH_VU_ID) === Number(activeCategoryId),
    );
  }, [services, activeCategoryId, searchQuery]);

  const activeCategory = useMemo(
    () => categories.find((item) => item.ID === activeCategoryId) || null,
    [categories, activeCategoryId],
  );

  return (
    <>
      <Header hasTopbar={false} />

      <main className="spa-service-page">
        {/* Banner Hero */}
        <section className="spa-service-hero">
          <div className="spa-service-hero__overlay">
            <motion.div
              className="spa-container spa-service-hero__content"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <h1>Bảng Giá & Dịch Vụ</h1>
              <div className="spa-service-breadcrumb">
                <Link href="/">Trang Chủ</Link>
                <span className="separator"></span>
                <span>Dịch Vụ</span>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="spa-service-list">
          <div className="spa-container">
            {/* Tiêu đề phần */}
            <motion.div
              className="spa-section-head"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <span className="spa-section-label">Lựa Chọn Hoàn Hảo</span>
              <h2>Menu Dịch Vụ Của SpaAsp</h2>
              <p>
                Khám phá hàng loạt liệu trình chăm sóc sắc đẹp và thư giãn đa
                dạng của chúng tôi. Hãy chọn một dịch vụ phù hợp nhất để nuông
                chiều bản thân hôm nay.
              </p>
            </motion.div>

            {/* Thanh điều hướng Danh Mục (Tabs) */}
            <div className="spa-service-filter-wrapper">
              <div className="spa-service-tabs">
                {loading ? (
                  <div className="spa-service-loading">
                    Đang tải danh mục...
                  </div>
                ) : (
                  categories.map((category) => {
                    const isActive = category.ID === activeCategoryId;
                    return (
                      <button
                        key={category.ID}
                        type="button"
                        className={`spa-service-tab ${isActive ? "active" : ""}`}
                        onClick={() => setActiveCategoryId(category.ID)}
                      >
                        {getCategoryName(category)}
                        {isActive && (
                          <motion.div
                            layoutId="activeTabIndicator"
                            className="active-indicator"
                          />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Thanh tìm kiếm dịch vụ */}
            <div style={{
              maxWidth: "500px",
              margin: "0 auto 40px",
              position: "relative",
            }}>
              <input
                type="text"
                placeholder="Tìm kiếm dịch vụ theo tên..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: "100%",
                  padding: "14px 20px 14px 48px",
                  borderRadius: "999px",
                  border: "2px solid #eee",
                  fontSize: "15px",
                  outline: "none",
                  transition: "all 0.3s ease",
                  boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
                  fontFamily: "inherit",
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = "#ff4f9a";
                  e.currentTarget.style.boxShadow = "0 4px 20px rgba(255, 79, 154, 0.15)";
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = "#eee";
                  e.currentTarget.style.boxShadow = "0 4px 15px rgba(0,0,0,0.05)";
                }}
              />
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#999"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  position: "absolute",
                  left: "18px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  pointerEvents: "none",
                }}
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>

            {/* Lời tựa cho danh mục đang chọn */}
            <AnimatePresence mode="wait">
              {activeCategory && (
                <motion.div
                  key={activeCategory.ID}
                  className="spa-service-category-note"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  <h3>{getCategoryName(activeCategory)}</h3>
                  <p>
                    {activeCategory.MO_TA ||
                      activeCategory.GHI_CHU ||
                      "Tổng hợp các dịch vụ nổi bật trong nhóm. Đặt lịch ngay để được tư vấn chi tiết."}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Lưới danh sách dịch vụ (Grid Layout) */}
            <motion.div
              className="spa-service-grid"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              key={activeCategoryId} // Thêm key để trigger lại animation khi đổi tab
            >
              {loading ? (
                <div className="spa-service-loading">
                  Đang tải dữ liệu dịch vụ...
                </div>
              ) : filteredServices.length ? (
                filteredServices.map((service) => {
                  const imageSrc = getImageSrc(service.HINH_ANH_URL);
                  return (
                    <motion.article
                      variants={cardVariants}
                      key={service.ID}
                      className="spa-service-card"
                    >
                      <div className="spa-service-card__imageWrap">
                        {imageSrc ? (
                          <img
                            src={imageSrc}
                            alt={service.TEN_DICH_VU}
                            loading="lazy"
                          />
                        ) : (
                          <div className="spa-service-card__placeholder">
                            SpaAsp Service
                          </div>
                        )}
                        <div className="spa-service-card__badge">
                          {formatDuration(service.THOI_LUONG_PHUT)}
                        </div>
                      </div>

                      <div className="spa-service-card__content">
                        <h3>{service.TEN_DICH_VU}</h3>
                        <p className="description-truncate">
                          {getServiceDescription(service)}
                        </p>

                        <div className="spa-service-card__priceRow">
                          <span className="price">
                            {formatCurrency(service.GIA_DICH_VU)}
                          </span>
                        </div>

                        <Link
                          href={`/dat-lich?serviceId=${service.ID}`}
                          className="spa-service-card__btn"
                        >
                          Đặt Lịch Ngay
                        </Link>
                      </div>
                    </motion.article>
                  );
                })
              ) : (
                <div className="spa-service-empty">
                  Hiện chưa có dịch vụ nào trong danh mục này. Vui lòng quay lại
                  sau!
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
