"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import "./lien-he.css";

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

export default function LienHePage() {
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
      setMessage("Vui lòng nhập nội dung liên hệ.");
      setIsSuccess(false);
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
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
        setMessage(json?.message || "Gửi liên hệ thất bại.");
        setIsSuccess(false);
        return;
      }

      setMessage("Gửi liên hệ thành công. Chúng tôi sẽ phản hồi sớm nhất.");
      setIsSuccess(true);
      setForm(initialForm);
    } catch (error) {
      console.error("Gửi liên hệ lỗi:", error);
      setMessage("Có lỗi xảy ra, vui lòng thử lại sau.");
      setIsSuccess(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header hasTopbar={false} />

      <main className="spa-contact-page">
        {/* Hero */}
        <section className="spa-contact-hero">
          <div className="spa-contact-hero__overlay">
            <div className="spa-container spa-contact-hero__content">
              <h1>Liên Hệ</h1>
              <div className="spa-contact-breadcrumb">
                <Link href="/">Trang Chủ</Link>
                <span>-</span>
                <span>Liên Hệ</span>
              </div>
            </div>
          </div>
        </section>

        {/* Heading */}
        <section className="spa-contact-section">
          <div className="spa-container">
            <div className="spa-section-head">
              <span className="spa-section-label">Kết Nối Cùng SpaNew</span>
              <h2>Chúng Tôi Luôn Sẵn Sàng Hỗ Trợ Bạn</h2>
              <p>
                Hãy gửi thắc mắc, yêu cầu tư vấn hoặc góp ý cho SpaNew. Giao
                diện được thiết kế đồng bộ với trang dịch vụ để tạo cảm giác
                hiện đại, mềm mại và chuyên nghiệp hơn.
              </p>
            </div>

            {/* Info cards */}
            <div className="spa-contact-info">
              <div className="spa-contact-info__item">
                <div className="spa-contact-info__icon">📍</div>
                <div>
                  <span>Địa chỉ</span>
                  <strong>Tam Kỳ, Quảng Nam</strong>
                </div>
              </div>

              <div className="spa-contact-info__item">
                <div className="spa-contact-info__icon">✉️</div>
                <div>
                  <span>Email</span>
                  <strong>ntdat121164@gmail.com</strong>
                </div>
              </div>

              <div className="spa-contact-info__item">
                <div className="spa-contact-info__icon">📞</div>
                <div>
                  <span>Số điện thoại</span>
                  <strong>0333953162</strong>
                </div>
              </div>
            </div>

            {/* Form + Map */}
            <div className="spa-contact-grid">
              <div className="spa-contact-formWrap">
                <span className="spa-contact-formWrap__label">
                  Liên Hệ Với Chúng Tôi
                </span>
                <h3>Bạn có câu hỏi hoặc cần tư vấn?</h3>
                <p>
                  Để lại thông tin để chúng tôi hỗ trợ nhanh chóng về dịch vụ,
                  đặt lịch, ưu đãi hoặc bất kỳ câu hỏi nào khác dành cho bạn.
                </p>

                <form className="spa-contact-form" onSubmit={handleSubmit}>
                  <div className="spa-contact-form__row">
                    <input
                      type="text"
                      name="HO_TEN"
                      placeholder="Họ và tên"
                      value={form.HO_TEN}
                      onChange={handleChange}
                    />
                    <input
                      type="email"
                      name="EMAIL"
                      placeholder="Email"
                      value={form.EMAIL}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="spa-contact-form__row">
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
                      placeholder="Tiêu đề"
                      value={form.TIEU_DE}
                      onChange={handleChange}
                    />
                  </div>

                  <textarea
                    name="NOI_DUNG"
                    placeholder="Nhập nội dung liên hệ..."
                    rows={7}
                    value={form.NOI_DUNG}
                    onChange={handleChange}
                  />

                  {message ? (
                    <div
                      className={`spa-contact-form__message ${
                        isSuccess ? "success" : "error"
                      }`}
                    >
                      {message}
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    className="spa-contact-form__submit"
                    disabled={loading}
                  >
                    {loading ? "Đang gửi..." : "Gửi liên hệ"}
                  </button>
                </form>
              </div>

              <div className="spa-contact-mapWrap">
                <iframe
                  title="SpaNew Map"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d122841.45831525287!2d108.40698246479709!3d15.567086088820697!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3169ce8382d64093%3A0xc3fa3097f48b0a!2zVGFtIEvhu7MsIFF14bqjbmcgTmFtLCBWaeG7h3QgTmFt!5e0!3m2!1svi!2s!4v1700000000000!5m2!1svi!2s"
                  width="100%"
                  height="100%"
                  style={{ border: 0, minHeight: "400px" }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
