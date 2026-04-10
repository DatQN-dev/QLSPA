"use client";

import React, { useState } from "react";
import { FiMapPin, FiMail, FiPhone } from "react-icons/fi";
import "./Contact.css";

const API_URL = "http://localhost:3000";

type FormState = {
  HO_TEN: string;
  EMAIL: string;
  SO_DIEN_THOAI: string;
  TIEU_DE: string;
  NOI_DUNG: string;
};

const initialForm: FormState = {
  HO_TEN: "",
  EMAIL: "",
  SO_DIEN_THOAI: "",
  TIEU_DE: "",
  NOI_DUNG: "",
};

export default function Contact() {
  const [form, setForm] = useState<FormState>(initialForm);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateForm = () => {
    if (!form.HO_TEN.trim()) {
      setMessage("Vui lòng nhập họ tên.");
      setIsSuccess(false);
      return false;
    }

    if (!form.EMAIL.trim()) {
      setMessage("Vui lòng nhập email.");
      setIsSuccess(false);
      return false;
    }

    if (!/^\S+@\S+\.\S+$/.test(form.EMAIL.trim())) {
      setMessage("Email không đúng định dạng.");
      setIsSuccess(false);
      return false;
    }

    if (!form.NOI_DUNG.trim()) {
      setMessage("Vui lòng nhập nội dung tin nhắn.");
      setIsSuccess(false);
      return false;
    }

    return true;
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");

    if (!validateForm()) return;

    try {
      setLoading(true);

      const res = await fetch(`${API_URL}/lien-he`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          HO_TEN: form.HO_TEN.trim(),
          EMAIL: form.EMAIL.trim(),
          SO_DIEN_THOAI: form.SO_DIEN_THOAI.trim() || null,
          TIEU_DE: form.TIEU_DE.trim() || null,
          NOI_DUNG: form.NOI_DUNG.trim(),
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        setMessage(json?.message || "Gửi liên hệ thất bại. Vui lòng thử lại.");
        setIsSuccess(false);
        return;
      }

      setMessage("Gửi liên hệ thành công. Chúng tôi sẽ phản hồi sớm nhất.");
      setIsSuccess(true);
      setForm(initialForm); // Xóa trắng form sau khi gửi thành công
    } catch (error) {
      console.error("Gửi liên hệ lỗi:", error);
      setMessage("Có lỗi xảy ra, vui lòng thử lại sau.");
      setIsSuccess(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="contact">
      {/* KHUNG GIỚI HẠN CHIỀU RỘNG */}
      <div className="contact__container">
        {/* 3 thẻ thông tin liên hệ */}
        <div className="contact__cards">
          <div className="contactCard">
            <FiMapPin aria-hidden="true" />
            <div>
              <h4>Địa chỉ</h4>
              <p>Tam Kỳ, Quảng Nam</p>
            </div>
          </div>

          <div className="contactCard">
            <FiMail aria-hidden="true" />
            <div>
              <h4>Email</h4>
              <p>
                <a href="mailto:ntdat121164@gmail.com">ntdat121164@gmail.com</a>
              </p>
            </div>
          </div>

          <div className="contactCard">
            <FiPhone aria-hidden="true" />
            <div>
              <h4>Số điện thoại</h4>
              <p>
                <a href="tel:0333953162">0333953162</a>
              </p>
            </div>
          </div>
        </div>

        <div className="contact__grid">
          {/* CỘT TRÁI: FORM */}
          <div className="contact__formBox">
            <div className="kicker">LIÊN HỆ</div>
            <h2 className="contact__title">Bạn có thắc mắc?</h2>
            <p className="contact__p">Chúng tôi luôn sẵn sàng hỗ trợ bạn.</p>

            <form className="cform" onSubmit={handleFormSubmit}>
              <div className="cform__row">
                <input
                  type="text"
                  name="HO_TEN"
                  placeholder="Họ và tên *"
                  value={form.HO_TEN}
                  onChange={handleChange}
                />
                <input
                  type="email"
                  name="EMAIL"
                  placeholder="Email *"
                  value={form.EMAIL}
                  onChange={handleChange}
                />
              </div>
              <div className="cform__row">
                <input
                  type="text"
                  name="SO_DIEN_THOAI"
                  placeholder="Số điện thoại"
                  value={form.SO_DIEN_THOAI}
                  onChange={handleChange}
                />
                <input
                  type="text"
                  name="TIEU_DE"
                  placeholder="Chủ đề"
                  value={form.TIEU_DE}
                  onChange={handleChange}
                />
              </div>
              <textarea
                name="NOI_DUNG"
                placeholder="Nội dung tin nhắn *"
                rows={5}
                value={form.NOI_DUNG}
                onChange={handleChange}
              />

              {/* Hiển thị thông báo Lỗi / Thành công */}
              {message && (
                <div
                  style={{
                    padding: "10px",
                    marginBottom: "15px",
                    borderRadius: "6px",
                    fontSize: "0.9rem",
                    fontWeight: "bold",
                    backgroundColor: isSuccess ? "#e6f4ea" : "#fce8e6",
                    color: isSuccess ? "#1e8e3e" : "#d93025",
                  }}
                >
                  {message}
                </div>
              )}

              <button type="submit" className="cform__btn" disabled={loading}>
                {loading ? "Đang gửi..." : "Gửi tin nhắn"}
              </button>
            </form>
          </div>

          {/* CỘT PHẢI: MAP */}
          <div className="contact__map">
            <iframe
              title="Bản đồ"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d122699.25586940087!2d108.38466632731835!3d15.580211603588975!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3169d76c1236173d%3A0xc66578a1bc7e1ee0!2zVGFtIEvhu7MsIFF14bqjbmcgTmFtLCBWaeG7h3QgTmFt!5e0!3m2!1svi!2s!4v1700000000000!5m2!1svi!2s"
              loading="lazy"
              style={{
                width: "100%",
                height: "100%",
                border: 0,
                minHeight: "400px",
                borderRadius: "16px",
              }}
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </section>
  );
}
