"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import "./Services.css";

const API_URL = "http://localhost:3000";

type DichVu = {
  ID: number;
  TEN_DICH_VU: string;
  GIA_DICH_VU?: number;
  THOI_LUONG_PHUT?: number;
  DANG_HOAT_DONG?: boolean;
  HINH_ANH_URL?: string | null;
};

type ServiceItem = {
  id: number;
  title: string;
  img: string;
  price?: number;
  duration?: number;
};

const fallbackServices: DichVu[] = [
  {
    ID: 1,
    TEN_DICH_VU: "Peel da",
    GIA_DICH_VU: 200000,
    THOI_LUONG_PHUT: 120,
    HINH_ANH_URL:
      "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?auto=format&fit=crop&w=1200&q=80",
  },
  {
    ID: 2,
    TEN_DICH_VU: "Trị mụn",
    GIA_DICH_VU: 350000,
    THOI_LUONG_PHUT: 60,
    HINH_ANH_URL:
      "https://images.unsplash.com/photo-1607602132700-068258f70894?auto=format&fit=crop&w=1200&q=80",
  },
  {
    ID: 3,
    TEN_DICH_VU: "Chăm sóc da mặt",
    GIA_DICH_VU: 300000,
    THOI_LUONG_PHUT: 75,
    HINH_ANH_URL:
      "https://images.unsplash.com/photo-1515377905703-c4788e51af15?q=80&w=1200&auto=format&fit=crop",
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

  if (
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    (payload as { data?: unknown }).data &&
    typeof (payload as { data?: unknown }).data === "object" &&
    "data" in
      ((payload as { data?: unknown }).data as Record<string, unknown>) &&
    Array.isArray(
      (((payload as { data?: unknown }).data as Record<string, unknown>)
        .data as unknown[] | undefined) ?? [],
    )
  ) {
    return (((payload as { data?: unknown }).data as Record<string, unknown>)
      .data ?? []) as T[];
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

function getImageSrc(path?: string | null) {
  if (!path) return "";
  const trimmed = String(path).trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    return `${API_URL}${trimmed}`;
  }

  return `${API_URL}/${trimmed}`;
}

export default function Services() {
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<DichVu[]>([]);

  useEffect(() => {
    let isMounted = true;

    const fetchServices = async () => {
      try {
        const res = await fetch(
          `${API_URL}/dich-vu/paginate?page=1&limit=6`,
        );

        let serviceData: DichVu[] = [];

        if (res.ok) {
          const json = await res.json();
          serviceData = normalizeList<DichVu>(json).filter(
            (item) => item && item.ID && item.DANG_HOAT_DONG !== false,
          );
        }

        if (isMounted) {
          setServices(serviceData.length ? serviceData : fallbackServices);
        }
      } catch (error) {
        console.error("Lỗi tải dịch vụ:", error);
        if (isMounted) {
          setServices(fallbackServices);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchServices();

    return () => {
      isMounted = false;
    };
  }, []);

  const uiServices: ServiceItem[] = useMemo(() => {
    return services.map((service) => ({
      id: service.ID,
      title: service.TEN_DICH_VU,
      img:
        getImageSrc(service.HINH_ANH_URL) || "/images/service-placeholder.jpg",
      price: service.GIA_DICH_VU,
      duration: service.THOI_LUONG_PHUT,
    }));
  }, [services]);

  const handleBooking = (serviceName: string) => {
    // TODO: Thêm logic mở modal đặt lịch hoặc chuyển hướng trang tại đây
    console.log(`Đang đặt lịch cho dịch vụ: ${serviceName}`);
    alert(`Bạn đã chọn đặt lịch: ${serviceName}`);
  };

  return (
    <section
      id="services"
      className="services"
      style={{ fontFamily: "'Times New Roman', Times, serif" }}
    >
      <div className="services__orb services__orb--1" />
      <div className="services__orb services__orb--2" />
      <div className="services__orb services__orb--3" />

      <div className="services__container">
        <div className="services__header">
          <h2 className="services__title">Spa &amp; Dịch vụ làm đẹp</h2>
        </div>

        <div className="services__grid">
          {loading ? (
            <div className="services__state">Đang tải dịch vụ...</div>
          ) : uiServices.length ? (
            uiServices.map((service, index) => (
              <article
                key={service.id}
                className="service-card"
                style={
                  {
                    ["--delay" as string]: `${index * 0.16}s`,
                  } as React.CSSProperties
                }
              >
                <div className="service-card__image">
                  <img
                    src={service.img}
                    alt={service.title}
                    loading="lazy"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.dataset.fallbackApplied) {
                        target.dataset.fallbackApplied = "true";
                        target.src = "/images/service-placeholder.jpg";
                      }
                    }}
                  />
                  <div className="service-card__duration">
                    {formatDuration(service.duration)}
                  </div>
                </div>

                <div className="service-card__body">
                  <h3 className="service-card__name">{service.title}</h3>

                  <div className="service-card__meta">
                    <div className="service-card__meta-item service-card__meta-item--price">
                      <span className="service-card__meta-label">Giá tiền</span>
                      <span className="service-card__meta-value">
                        {formatCurrency(service.price)}
                      </span>
                    </div>

                    <div className="service-card__meta-item">
                      <span className="service-card__meta-label">
                        Thời lượng
                      </span>
                      <span className="service-card__meta-value">
                        {formatDuration(service.duration)}
                      </span>
                    </div>
                  </div>

                  {/* Nút đặt lịch mới được thêm vào */}
                  <button
                    className="service-card__book-btn"
                    onClick={() => handleBooking(service.title)}
                  >
                    Đặt lịch
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="services__state">Chưa có dịch vụ nào.</div>
          )}
        </div>

        {/* Nút xem tất cả dịch vụ */}
        {!loading && uiServices.length > 0 && (
          <div style={{ textAlign: "center", marginTop: "40px" }}>
            <Link
              href="/dich-vu"
              style={{
                display: "inline-block",
                padding: "14px 40px",
                background: "linear-gradient(135deg, #ff4f9a, #b96bff)",
                color: "#fff",
                borderRadius: "999px",
                fontSize: "16px",
                fontWeight: 600,
                textDecoration: "none",
                boxShadow: "0 8px 20px rgba(255, 79, 154, 0.3)",
                transition: "all 0.3s ease",
              }}
            >
              Xem tất cả dịch vụ →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
