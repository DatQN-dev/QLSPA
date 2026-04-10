"use client";

import React, { useEffect, useState } from "react";
import "./BackToTop.css";

export default function BackToTop() {
  const [show, setShow] = useState<boolean>(false);

  useEffect(() => {
    const onScroll = (): void => {
      setShow(window.scrollY > 500);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = (): void => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <button
      type="button"
      className={`btt ${show ? "btt--show" : ""}`}
      onClick={scrollToTop}
      aria-label="Quay lại đầu trang"
    >
      <span className="btt__icon">↑</span>
      <div className="btt__wave"></div>
    </button>
  );
}