"use client";

import React from "react";
import {
  FaFacebookF,
  FaTwitter,
  FaInstagram,
  FaLinkedinIn,
} from "react-icons/fa";
import "./Footer.css";

const SERVICES = [
  "Chăm sóc da mặt",
  "Massage thư giãn",
  "Tắm khoáng thảo mộc",
  "Chăm sóc cơ thể",
  "Liệu pháp đá nóng",
  "Waxing chuyên sâu",
];

const WORKING_HOURS = [
  { day: "Thứ Hai - Thứ Sáu", time: "09:00 – 22:00" },
  { day: "Thứ Bảy", time: "09:00 – 20:00" },
  { day: "Chủ Nhật", time: "09:00 – 17:00" },
];

export default function Footer() {
  return (
    <footer className="footer">
      {/* KHUNG CHỐNG TRÀN TUYỆT ĐỐI */}
      <div className="footer__container">
        <div className="footer__grid">
          {/* Cột 1: Giới thiệu & Newsletter */}
          <div className="footer__col">
            <h3 className="footer__logo">
              Spa<span>New</span>
            </h3>
            <p className="footer__text">
              Nơi khơi nguồn vẻ đẹp và sự thư giãn tuyệt đối cho tâm hồn bạn.
            </p>
            <div className="footer__newsletter">
              <input type="email" placeholder="Email của bạn..." />
              <button type="button">Gửi</button>
            </div>
          </div>

          {/* Cột 2: Dịch vụ */}
          <div className="footer__col">
            <h4 className="footer__title">Dịch vụ</h4>
            <ul className="footer__links">
              {SERVICES.map((s) => (
                <li key={s}>
                  <a href="#">› {s}</a>
                </li>
              ))}
            </ul>
          </div>

          {/* Cột 3: Giờ làm việc */}
          <div className="footer__col">
            <h4 className="footer__title">Giờ hoạt động</h4>
            <ul className="footer__hours">
              {WORKING_HOURS.map((item) => (
                <li key={item.day}>
                  <span>{item.day}</span>
                  <strong>{item.time}</strong>
                </li>
              ))}
            </ul>
          </div>

          {/* Cột 4: Liên hệ & Social */}
          <div className="footer__col">
            <h4 className="footer__title">Liên hệ</h4>
            <p className="footer__info">📍 Tam Kỳ, Quảng Nam</p>
            <p className="footer__info">✉ ntdat121164@gmail.com</p>
            <p className="footer__info">📞 0333 953 162</p>

            <div className="footer__social">
              <a href="#" aria-label="Facebook">
                <FaFacebookF />
              </a>
              <a href="#" aria-label="Instagram">
                <FaInstagram />
              </a>
              <a href="#" aria-label="Twitter">
                <FaTwitter />
              </a>
              <a href="#" aria-label="LinkedIn">
                <FaLinkedinIn />
              </a>
            </div>
          </div>
        </div>

        {/* Dòng bản quyền dưới cùng */}
        <div className="footer__bottom">
          <p>© {new Date().getFullYear()} SpaNew. Thiết kế bởi N.T.Đạt.</p>
        </div>
      </div>
    </footer>
  );
}
