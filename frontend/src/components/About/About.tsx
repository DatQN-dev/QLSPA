"use client";

import React, { useEffect, useRef, useState } from "react";
import "./About.css";

export default function About() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const video = videoRef.current;
    if (!wrap || !video) return;

    const io = new IntersectionObserver(
      async ([entry]) => {
        if (entry.isIntersecting) {
          try {
            await video.play();
          } catch (e) {
            console.warn("Autoplay blocked:", e);
          }
        } else {
          video.pause();
        }
      },
      { threshold: 0.4 },
    );

    io.observe(wrap);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className={`about ${visible ? "is-visible" : ""}`}
    >
      <div className="about__container">
        <div className="about__grid">
          <div className="about__media" ref={wrapRef}>
            <div className="about__videoBox">
              <video
                ref={videoRef}
                className="about__video"
                muted
                playsInline
                loop
                preload="metadata"
                poster="https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1200&q=80"
              >
                <source src="/videos/about-spa.mp4" type="video/mp4" />
              </video>
              <div className="about__videoOverlay" />
            </div>
          </div>

          <div className="about__content">
            <span className="about__tag">Giới thiệu</span>

            <h2 className="about__title">
              Không gian chăm sóc da và thư giãn nhẹ nhàng dành riêng cho bạn
            </h2>

            <p className="about__text">
              Chúng tôi mang đến các liệu trình chăm sóc da an toàn, quy trình
              chỉn chu và trải nghiệm thư giãn trong không gian tinh tế, dễ
              chịu.
            </p>

            <p className="about__text">
              Mỗi khách hàng đều được tư vấn phù hợp để lựa chọn dịch vụ đúng
              nhu cầu, giúp làn da được chăm sóc tốt hơn và duy trì vẻ rạng rỡ
              lâu dài.
            </p>

            <div className="about__cards">
              <div className="aboutCard">
                <h4>10+ năm kinh nghiệm</h4>
                <p>
                  Đội ngũ tận tâm, quy trình chăm sóc rõ ràng và chuyên nghiệp.
                </p>
              </div>

              <div className="aboutCard">
                <h4>Liệu trình tối ưu</h4>
                <p>
                  Ưu tiên hiệu quả, an toàn và phù hợp với từng tình trạng da.
                </p>
              </div>
            </div>

            <div className="about__actions">
              <a href="#services" className="about__btn about__btn--primary">
                Khám phá dịch vụ
              </a>
              <a href="/dat-lich" className="about__btn about__btn--outline">
                Đặt lịch ngay
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
