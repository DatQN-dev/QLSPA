"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { FiGlobe, FiHeart, FiUsers } from "react-icons/fi";
import { IconType } from "react-icons";
import "./Counter.css";

interface StatItem {
  label: string;
  value: number;
  suffix: string;
  icon: IconType;
}

const stats: StatItem[] = [
  { label: "Khách hàng toàn cầu", value: 978, suffix: "+", icon: FiGlobe },
  { label: "Sức khỏe & Spa", value: 967, suffix: "+", icon: FiHeart },
  { label: "Khách hàng hài lòng", value: 989, suffix: "+", icon: FiUsers },
];

function CountUp({ to, duration = 1500, suffix = "" }: { to: number; duration?: number; suffix?: string }) {
  const [n, setN] = useState<number>(0);

  useEffect(() => {
    let raf: number;
    const startTime = performance.now();
    const tick = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      setN(Math.floor(easedProgress * to));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration]);

  return <span className="counter__number">{n}{suffix}</span>;
}

export default function Counter() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isStarted, setIsStarted] = useState<boolean>(false);

  useEffect(() => {
    const target = sectionRef.current;
    if (!target || isStarted) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsStarted(true);
        observer.disconnect();
      }
    }, { threshold: 0.3 });

    observer.observe(target);
    return () => observer.disconnect();
  }, [isStarted]);

  return (
    <section className="counter" ref={sectionRef}>
      <div className="counter__bg" aria-hidden="true" />
      <div className="counter__overlay" aria-hidden="true" />

      {/* VÒNG KIM CÔ CHỐNG TRÀN */}
      <div className="counter__container">
        <div className="counter__grid">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="counter-card">
                <div className="counter-card__icon">
                  <Icon />
                </div>
                <h3 className="counter-card__label">{s.label}</h3>
                <div className="counter-card__value">
                  {isStarted ? (
                    <CountUp to={s.value} suffix={s.suffix} />
                  ) : (
                    <span className="counter__number">0{s.suffix}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}