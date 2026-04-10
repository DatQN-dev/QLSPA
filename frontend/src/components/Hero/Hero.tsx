"use client";

import React from "react";
import "./Hero.css";

export default function Hero() {
  return (
    <section id="hero" className="hero">
      <video
        className="hero__video"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
      >
        <source src="/videos/hero-spa.mp4" type="video/mp4" />
        Trình duyệt của bạn không hỗ trợ video.
      </video>

      <div className="hero__overlay" />

      <div className="hero__container">
        <div className="hero__content">
          <div className="hero__kicker"></div>

          <h1 className="hero__title">
            Không gian thư&nbsp;giãn <br /> chăm sóc sắc đẹp chuyên sâu
          </h1>

          <p className="hero__desc">
            Trải nghiệm liệu trình massage, chăm sóc da và phục hồi năng lượng
            trong không gian sang trọng, êm dịu và đầy thư thái.
          </p>

          <div className="hero__actions">
            <a className="hero__btn" href="/dat-lich">
              Đặt lịch ngay
            </a>
            <a className="hero__btn hero__btn--ghost" href="/gioi-thieu">
              Xem thêm
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
