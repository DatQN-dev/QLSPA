"use client";

import React, { useEffect, useMemo, useState } from "react";
import "./Testimonials.css";
import Image from "next/image";

interface Testimonial {
  name: string;
  role: string;
  img: string;
  text: string;
  stars: number;
}

const data: Testimonial[] = [
  {
    name: "Mỹ Trinh",
    role: "Quản lý nhân sự",
    img: "/a4.jpg",
    text: "Không gian rất thư giãn, nhân viên nhiệt tình và chuyên nghiệp. Sau liệu trình, cơ thể nhẹ nhàng và thoải mái hơn hẳn.",
    stars: 4,
  },
  {
    name: "Nguyễn Đạt",
    role: "Kỹ sư phần mềm",
    img: "/image.png",
    text: "Dịch vụ massage rất tốt, kỹ thuật viên làm đúng lực và đúng điểm đau. Mình sẽ quay lại và giới thiệu cho bạn bè.",
    stars: 5,
  },
  {
    name: "Thanh Hiền",
    role: "Khách hàng",
    img: "/a5.jpg",
    text: "Trải nghiệm tuyệt vời! Không gian sạch sẽ, sản phẩm thơm dịu và đội ngũ chăm sóc rất tận tâm. Rất đáng thử!",
    stars: 5,
  },
  {
    name: "Hoàng Mẫn",
    role: "Khách hàng",
    img: "/a3.jpg",
    text: "Cảm nhận rõ rệt sự thay đổi của làn da sau buổi chăm sóc chuyên sâu. Không gian spa thực sự đẳng cấp.",
    stars: 5,
  },
];

export default function Testimonials() {
  const [start, setStart] = useState<number>(0);
  const [paused, setPaused] = useState<boolean>(false);

  const shown = useMemo<Testimonial[]>(
    () => [data[start], data[(start + 1) % data.length]],
    [start],
  );

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setStart((p) => (p + 1) % data.length);
    }, 5000);
    return () => clearInterval(id);
  }, [paused]);

  const prev = (): void => setStart((p) => (p - 1 + data.length) % data.length);
  const next = (): void => setStart((p) => (p + 1) % data.length);

  return (
    <section className="testimonial" id="testimonials">
      <div className="testimonial__bg" aria-hidden="true" />
      <div className="testimonial__overlay" />

      {/* VÒNG KIM CÔ CHỐNG TRÀN */}
      <div className="testimonial__container">
        <div className="testimonial__header">
          <div className="testimonial__kicker">ĐÁNH GIÁ</div>
          <h2 className="testimonial__title">Khách hàng nói gì về chúng tôi!</h2>
        </div>

        <div className="testimonial__controls">
          <div className="testimonial__arrows">
            <button onClick={prev} aria-label="Trước">←</button>
            <button onClick={next} aria-label="Sau">→</button>
          </div>
        </div>

        <div
          className="testimonial__grid"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {shown.map((t, idx) => (
            <article key={`${t.name}-${idx}`} className="tcard">
              <div className="tcard__quote">”</div>
              <div className="tcard__stars">
                {[...Array(5)].map((_, i) => (
                  <span key={i} className={i < t.stars ? "on" : "off"}>★</span>
                ))}
              </div>
              <p className="tcard__text">{t.text}</p>
              <div className="tcard__person">
                <div className="tcard__avatar">
                  <Image
                    src={t.img}
                    alt={t.name}
                    width={60}
                    height={60}
                    style={{ objectFit: "cover" }}
                  />
                </div>
                <div className="tcard__info">
                  <div className="tcard__name">{t.name}</div>
                  <div className="tcard__role">{t.role}</div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}