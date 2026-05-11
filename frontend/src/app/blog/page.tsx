"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion"; // Thêm thư viện hiệu ứng
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import "./blog.css";

type BlogItem = {
  ID: number;
  MA_BLOG: string;
  TIEU_DE: string;
  TOM_TAT: string | null;
  NOI_DUNG: string;
  HINH_ANH_URL: string | null;
  SLUG: string | null;
  DANG_HIEN_THI: boolean;
  CREATED_AT?: string;
  UPDATED_AT?: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

// Dữ liệu mẫu hiển thị nếu API lỗi, giúp trang luôn đẹp
const fallbackBlogs: BlogItem[] = [
  {
    ID: 1,
    MA_BLOG: "BLG001",
    TIEU_DE: "Bí quyết giữ làn da căng mướt trong mùa hanh khô",
    TOM_TAT:
      "Thời tiết chuyển mùa làm da dễ mất nước. Cùng SpaAsp khám phá 5 bước cấp ẩm chuyên sâu giúp da luôn rạng rỡ, căng tràn sức sống.",
    NOI_DUNG: "",
    HINH_ANH_URL:
      "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?q=80&w=1200&auto=format&fit=crop",
    SLUG: "bi-quyet-giu-lan-da-cang-muot",
    DANG_HIEN_THI: true,
    CREATED_AT: new Date().toISOString(),
  },
  {
    ID: 2,
    MA_BLOG: "BLG002",
    TIEU_DE: "Đá nóng Himalaya: Liệu pháp chữa lành tuyệt vời",
    TOM_TAT:
      "Massage đá nóng không chỉ giúp giải tỏa căng thẳng cơ bắp mà còn đả thông kinh lạc, mang lại giấc ngủ sâu và ngon hơn.",
    NOI_DUNG: "",
    HINH_ANH_URL:
      "https://images.unsplash.com/photo-1515377905703-c4788e51af15?q=80&w=1200&auto=format&fit=crop",
    SLUG: "da-nong-himalaya-lieu-phap-chua-lanh",
    DANG_HIEN_THI: true,
    CREATED_AT: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    ID: 3,
    MA_BLOG: "BLG003",
    TIEU_DE: "Tại sao bạn nên tẩy tế bào chết định kỳ?",
    TOM_TAT:
      "Lớp sừng già cỗi sẽ ngăn cản dưỡng chất thẩm thấu. Tìm hiểu tần suất tẩy tế bào chết chuẩn khoa học cho từng loại da.",
    NOI_DUNG: "",
    HINH_ANH_URL:
      "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?q=80&w=1200&auto=format&fit=crop",
    SLUG: "tai-sao-nen-tay-te-bao-chet",
    DANG_HIEN_THI: true,
    CREATED_AT: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
];

// Hàm xử lý URL ảnh an toàn
function getImageSrc(path?: string | null) {
  if (!path)
    return "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?q=80&w=1200&auto=format&fit=crop";
  const trimmed = String(path).trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://"))
    return trimmed;
  if (trimmed.startsWith("/")) return `${API_URL}${trimmed}`;
  return `${API_URL}/${trimmed}`;
}

// Hàm chuẩn hóa tiếng Việt (Fix dứt điểm lỗi tách dấu)
function safeText(text?: string | null) {
  if (!text) return "";
  return text.normalize("NFC");
}

// Cấu hình Animation
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.15 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: "easeOut" as const },
  },
};

export default function BlogPage() {
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBlogs = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/blog`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        });

        if (!res.ok) throw new Error("Fetch failed");
        const data = await res.json();

        if (Array.isArray(data) && data.length > 0) {
          setBlogs(data);
        } else {
          setBlogs(fallbackBlogs); // Dùng dữ liệu mẫu nếu API rỗng
        }
      } catch (err) {
        console.error("Lỗi tải bài viết:", err);
        setBlogs(fallbackBlogs); // Tránh bị trống trang khi lỗi mạng
      } finally {
        setLoading(false);
      }
    };

    fetchBlogs();
  }, []);

  const visibleBlogs = useMemo(() => {
    return blogs.filter((item) => item.DANG_HIEN_THI);
  }, [blogs]);

  const formatDate = (date?: string) => {
    if (!date) return "";
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(date));
  };

  const getBlogHref = (_item: BlogItem) => {
    return "https://www.vinmec.com/vie/bai-viet/cham-soc-da-mat-dung-cach-vi";
  };

  return (
    <>
      <Header hasTopbar={false} />

      <main className="spa-blog-page">
        {/* Banner Hero */}
        <section className="spa-blog-hero">
          <div className="spa-blog-hero__overlay">
            <motion.div
              className="spa-container spa-blog-hero__content"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <h1>Tạp Chí Làm Đẹp</h1>
              <div className="spa-blog-breadcrumb">
                <Link href="/">Trang Chủ</Link>
                <span className="separator"></span>
                <span>Blogs</span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Heading & Intro */}
        <section className="spa-blog-intro">
          <div className="spa-container">
            <motion.div
              className="spa-section-head"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <span className="spa-section-label">Góc Chia Sẻ</span>
              <h2>Bí Quyết Chăm Sóc Da & Thư Giãn</h2>
              <p>
                Cùng SpaAsp khám phá những kiến thức làm đẹp chuẩn khoa học, các
                xu hướng chăm sóc da mới nhất và nghệ thuật tận hưởng cuộc sống
                mỗi ngày.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Danh sách Blog Grid */}
        <section className="spa-blog-list">
          <div className="spa-container">
            {loading ? (
              <div className="spa-blog-loading">
                Đang tải danh sách bài viết...
              </div>
            ) : visibleBlogs.length === 0 ? (
              <div className="spa-blog-empty">
                Hiện chưa có bài viết nào được xuất bản.
              </div>
            ) : (
              <motion.div
                className="spa-blog-grid"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
              >
                {visibleBlogs.map((item) => {
                  const imageSrc = getImageSrc(item.HINH_ANH_URL);

                  return (
                    <motion.article
                      key={item.ID}
                      variants={cardVariants}
                      className="spa-blog-card"
                    >
                      <Link
                        href={getBlogHref(item)}
                        className="spa-blog-card__imageWrap"
                      >
                        <img
                          src={imageSrc}
                          alt={safeText(item.TIEU_DE)}
                          loading="lazy"
                        />
                        <div className="spa-blog-card__overlay">
                          <span className="read-more-text">Đọc bài viết</span>
                        </div>
                      </Link>

                      <div className="spa-blog-card__content">
                        <div className="spa-blog-card__meta">
                          <span className="date">
                            ⏳ {formatDate(item.CREATED_AT)}
                          </span>
                          <span className="dot">•</span>
                          <span className="category">Tin tức Spa</span>
                        </div>

                        <h3>
                          <Link href={getBlogHref(item)}>
                            {safeText(item.TIEU_DE)}
                          </Link>
                        </h3>

                        <p className="description-truncate">
                          {safeText(item.TOM_TAT) ||
                            "Bài viết đang được cập nhật nội dung tóm tắt chi tiết."}
                        </p>

                        <div className="spa-blog-card__footer">
                          <Link
                            href={getBlogHref(item)}
                            className="spa-blog-link"
                          >
                            Xem chi tiết <span className="arrow">→</span>
                          </Link>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </motion.div>
            )}
          </div>
        </section>

        {/* Call to Action (CTA) */}
        <section className="spa-blog-cta">
          <motion.div
            className="spa-container spa-blog-cta__box"
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="cta-content">
              <span className="spa-section-label text-white">
                Trải Nghiệm Thực Tế
              </span>
              <h2>Sẵn sàng để chúng tôi chăm sóc làn da của bạn?</h2>
              <p>
                Đừng chỉ đọc lý thuyết, hãy để các chuyên gia của SpaAsp giúp
                bạn sở hữu làn da khỏe đẹp như ý muốn ngay hôm nay.
              </p>
            </div>
            <Link href="/dat-lich" className="spa-blog-btn spa-blog-btn--light">
              Đặt lịch tư vấn
            </Link>
          </motion.div>
        </section>
      </main>

      <Footer />
    </>
  );
}
