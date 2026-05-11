"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FiClock, FiArrowRight } from "react-icons/fi";
import Image from "next/image"; // Sử dụng Image của Next.js cho chuẩn
import "./Blog.css";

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

export default function Blogs() {
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchBlogs = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(`${API_URL}/blog`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error("Không thể tải danh sách bài viết");
        }

        const data = await res.json();
        // Xử lý dữ liệu trả về giống như các trang khác
        let rawData = [];
        if (Array.isArray(data)) {
          rawData = data;
        } else if (data && data.data && Array.isArray(data.data)) {
          rawData = data.data;
        }

        setBlogs(rawData);
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        console.error(err);
        setError("Đã xảy ra lỗi khi tải bài viết.");
      } finally {
        setLoading(false);
      }
    };

    fetchBlogs();

    return () => controller.abort();
  }, []);

  // Chỉ lấy những bài viết đang hiển thị
  const visibleBlogs = useMemo(() => {
    return blogs.filter((item) => item.DANG_HIEN_THI !== false);
  }, [blogs]);

  const formatDate = (date?: string) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const getBlogHref = (_item: BlogItem) => {
    return "https://www.vinmec.com/vie/bai-viet/cham-soc-da-mat-dung-cach-vi";
  };

  const getBlogImage = (item: BlogItem) => {
    if (item.HINH_ANH_URL) {
      if (item.HINH_ANH_URL.startsWith("http")) return item.HINH_ANH_URL;
      return `${API_URL}${item.HINH_ANH_URL}`;
    }
    return "https://images.unsplash.com/photo-1515377905703-c4788e51af15?q=80&w=1200&auto=format&fit=crop";
  };

  return (
    <section id="blogs" className="blogs">
      <div className="blogs__bg blogs__bg--1" />
      <div className="blogs__bg blogs__bg--2" />

      <div className="blogs__container">
        <header className="blogs__header">
          <span className="blogs__kicker">BÀI VIẾT NỔI BẬT</span>
          <h2 className="blogs__title">Góc chia sẻ làm đẹp & thư giãn</h2>
        </header>

        {loading ? (
          <div className="blogs__grid">
            {Array.from({ length: 3 }).map((_, index) => (
              <article key={index} className="blogCard blogCard--skeleton">
                <div className="blogCard__media skeleton-box" />
                <div className="blogCard__content">
                  <div className="skeleton-line skeleton-line--sm" />
                  <div className="skeleton-line" />
                  <div className="skeleton-line" />
                  <div className="skeleton-line skeleton-line--short" />
                </div>
              </article>
            ))}
          </div>
        ) : error ? (
          <div className="blogs__empty">
            <p>{error}</p>
          </div>
        ) : visibleBlogs.length === 0 ? (
          <div className="blogs__empty">
            <p>Hiện tại chưa có bài viết nào.</p>
          </div>
        ) : (
          <div className="blogs__grid">
            {visibleBlogs.slice(0, 3).map(
              (
                item,
                index, // Giới hạn hiển thị 3 bài nổi bật nhất
              ) => (
                <article
                  key={item.ID}
                  className="blogCard"
                  style={{
                    animationDelay: `${index * 0.15}s`,
                  }}
                >
                  <Link href={getBlogHref(item)} className="blogCard__media">
                    <Image
                      src={getBlogImage(item)}
                      alt={item.TIEU_DE || "Blog image"}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="blogCard__img"
                      unoptimized={true} // Xử lý lỗi ảnh localhost như phần trước
                    />
                    <div className="blogCard__overlay" />
                    <span className="blogCard__badge">
                      {item.MA_BLOG || "Làm đẹp"}
                    </span>
                  </Link>

                  <div className="blogCard__content">
                    <div className="blogCard__meta">
                      <span className="blogCard__date">
                        <FiClock />
                        {formatDate(item.CREATED_AT)}
                      </span>
                    </div>

                    <h3 className="blogCard__title">
                      <Link href={getBlogHref(item)}>{item.TIEU_DE}</Link>
                    </h3>

                    <p className="blogCard__excerpt">
                      {item.TOM_TAT || "Nhấp để đọc chi tiết bài viết này..."}
                    </p>

                    <Link href={getBlogHref(item)} className="blogCard__btn">
                      Đọc tiếp
                      <FiArrowRight />
                    </Link>
                  </div>
                </article>
              ),
            )}
          </div>
        )}
      </div>
    </section>
  );
}
