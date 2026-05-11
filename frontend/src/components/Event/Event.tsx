"use client";

import React, { useState, useEffect } from "react";
import { FiCalendar, FiClock, FiMapPin } from "react-icons/fi";
import Image from "next/image";
import Link from "next/link";
import "./Event.css";

const API_URL = "http://localhost:3000";

interface EventItem {
  id: string | number;
  title: string;
  desc: string;
  date: string;
  time: string;
  location: string;
  img: string;
}

// Dữ liệu mẫu đề phòng trường hợp chưa có sự kiện nào
const fallbackEvents: EventItem[] = [
  {
    id: "fb1",
    title: "Gói thư giãn cho cặp đôi",
    desc: "Trải nghiệm thư giãn dành cho hai người với massage body, ngâm chân thảo mộc và trà thảo mộc miễn phí.",
    date: "17 Thg 2",
    time: "10:00 - 12:00",
    location: "Hà Nội",
    img: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "fb2",
    title: "Hội thảo da khỏe - da đẹp",
    desc: "Chuyên gia chia sẻ quy trình chăm sóc da đúng cách, chọn sản phẩm phù hợp và giải đáp các thắc mắc.",
    date: "23 Thg 2",
    time: "10:00 - 12:00",
    location: "Đà Nẵng",
    img: "https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?auto=format&fit=crop&w=900&q=80",
  },
];

const fallbackImg =
  "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=900&q=80";

// Hàm xử lý đường dẫn ảnh chuẩn
function getImageSrc(path?: string | null) {
  if (!path) return fallbackImg;

  const trimmed = String(path).trim();
  if (!trimmed) return fallbackImg;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    return `${API_URL}${trimmed}`;
  }

  return `${API_URL}/${trimmed}`;
}

export default function Event() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchEvents = async () => {
      try {
        const res = await fetch(
          `${API_URL}/su-kien/paginate?page=1&limit=3`,
        );

        if (res.ok) {
          const json = await res.json();
          let rawData = [];

          if (Array.isArray(json)) {
            rawData = json;
          } else if (json && json.data && Array.isArray(json.data)) {
            rawData = json.data;
          }

          if (rawData.length > 0) {
            const formattedEvents = rawData.map((item: any) => ({
              id: item.ID || Math.random(),
              title: item.TEN_SU_KIEN || "Sự kiện chưa có tên",
              desc:
                item.MO_TA_NGAN || item.NOI_DUNG || "Đang cập nhật mô tả...",
              date: item.THOI_GIAN_BAT_DAU
                ? new Intl.DateTimeFormat("vi-VN", {
                    day: "2-digit",
                    month: "short",
                  }).format(new Date(item.THOI_GIAN_BAT_DAU))
                : "--/--/----",
              time: item.THOI_GIAN_BAT_DAU
                ? new Intl.DateTimeFormat("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(item.THOI_GIAN_BAT_DAU))
                : "--:--",
              location: item.DIA_DIEM || "SpaNew Center",
              img: getImageSrc(item.ANH_SU_KIEN),
            }));

            if (isMounted) setEvents(formattedEvents);
            return;
          }
        }

        if (isMounted) setEvents(fallbackEvents);
      } catch (error) {
        console.error("Lỗi khi tải sự kiện:", error);
        if (isMounted) setEvents(fallbackEvents);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchEvents();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section id="events" className="events">
      <div className="events__container">
        <div className="events__header">
          <div className="events__kicker">SỰ KIỆN NỔI BẬT</div>
          <h2 className="events__title">Lịch trình sắp diễn ra</h2>
        </div>

        <div className="events__grid">
          {loading ? (
            <div className="events__loading">Đang tải danh sách sự kiện...</div>
          ) : events.length > 0 ? (
            events.map((e, index) => (
              <article
                className="event-card"
                key={e.id}
                style={
                  {
                    ["--delay" as string]: `${index * 0.1}s`,
                  } as React.CSSProperties
                }
              >
                <div className="event-card__media">
                  <div className="event-card__img-box">
                    <Image
                      src={e.img}
                      alt={e.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 300px"
                      className="event-card__img"
                      unoptimized={true}
                    />
                  </div>
                </div>

                <div className="event-card__content">
                  <h3 className="event-card__title">{e.title}</h3>
                  <p className="event-card__desc">{e.desc}</p>

                  <ul className="event-card__meta">
                    <li>
                      <div className="meta-icon">
                        <FiCalendar />
                      </div>
                      <span>{e.date}</span>
                    </li>
                    <li>
                      <div className="meta-icon">
                        <FiClock />
                      </div>
                      <span>{e.time}</span>
                    </li>
                    <li>
                      <div className="meta-icon">
                        <FiMapPin />
                      </div>
                      <span>{e.location}</span>
                    </li>
                  </ul>

                  <button className="event-card__btn">Xem chi tiết</button>
                </div>
              </article>
            ))
          ) : (
            <div className="events__empty">Hiện tại chưa có sự kiện nào.</div>
          )}
        </div>

        {/* Nút xem tất cả sự kiện */}
        {!loading && events.length > 0 && (
          <div style={{ textAlign: "center", marginTop: "40px" }}>
            <Link
              href="/su-kien"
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
              Xem tất cả sự kiện →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
