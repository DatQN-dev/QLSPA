"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import styles from "./quen-mat-khau.module.css";

export default function ForgotPasswordPage() {
  const router = useRouter();

  // State quản lý quá trình (1: Nhập Email, 2: Nhập OTP, 3: Đổi mật khẩu mới)
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // State lưu trữ dữ liệu
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [matKhauMoi, setMatKhauMoi] = useState("");
  const [xacNhanMatKhau, setXacNhanMatKhau] = useState("");

  // State quản lý lỗi, thành công và loading
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // --- BƯỚC 1: GỬI OTP VỀ EMAIL ---
  const handleSendOtp = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch(`http://localhost:3000/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Email không tồn tại trong hệ thống.");
        return;
      }

      setSuccess("Mã OTP đã được gửi! Vui lòng kiểm tra hộp thư.");
      setStep(2); // Chuyển sang form nhập OTP
    } catch (err) {
      setError("Không thể kết nối tới server.");
    } finally {
      setLoading(false);
    }
  };

  // --- BƯỚC 2: KIỂM TRA OTP TRÊN GIAO DIỆN ---
  // --- BƯỚC 2: GỬI OTP XUỐNG BACKEND ĐỂ KIỂM TRA ---
  const handleVerifyOtp = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    if (otp.trim().length !== 6) {
      setError("Mã OTP phải bao gồm 6 chữ số!");
      setLoading(false);
      return;
    }

    try {
      // Gọi API verify-otp vừa tạo ở Backend
      const res = await fetch(`http://localhost:3000/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          otp: otp.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Nếu mã sai hoặc hết hạn -> Báo lỗi ngay lập tức
        setError(data.message || "Mã OTP không hợp lệ.");
        return;
      }

      // API trả về thành công -> Mã đúng -> Chuyển sang Bước 3
      setSuccess("Mã xác nhận chính xác! Mời bạn nhập mật khẩu mới.");
      setStep(3);
    } catch (err) {
      setError("Không thể kết nối tới server.");
    } finally {
      setLoading(false);
    }
  };

  // --- BƯỚC 3: GỬI MẬT KHẨU MỚI & OTP XUỐNG BACKEND ---
  const handleResetPassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    if (matKhauMoi !== xacNhanMatKhau) {
      setError("Mật khẩu xác nhận không khớp!");
      setLoading(false);
      return;
    }

    try {
      // API của bạn yêu cầu cả 3 trường này để xử lý đổi mật khẩu
      const res = await fetch(`http://localhost:3000/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          otp: otp.trim(),
          matKhauMoi: matKhauMoi,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Nếu Backend báo lỗi OTP sai hoặc hết hạn, ta quay lại bước 2
        setError(data.message || "Mã OTP không đúng hoặc đã hết hạn.");
        if (data.message && data.message.includes("OTP")) {
          setStep(2);
        }
        return;
      }

      alert("Đổi mật khẩu thành công! Vui lòng đăng nhập lại.");
      router.push("/login");
    } catch (err) {
      setError("Không thể kết nối tới server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.authCard}>
        {/* Header */}
        <div className={styles.cardHeader}>
          <div className={styles.logoInfo}>
            <span className={styles.icon}>🚀</span>
            <span className={styles.companyName}>Spa & Thẩm Mỹ</span>
          </div>
          <div className={styles.viewTitle}>Khôi phục mật khẩu</div>
        </div>

        {/* Thông báo Thành công (Màu xanh) */}
        {success && (
          <p
            className={styles.successMessage}
            style={{
              color: "green",
              textAlign: "center",
              marginBottom: "15px",
            }}
          >
            {success}
          </p>
        )}

        {/* BƯỚC 1: NHẬP EMAIL */}
        {step === 1 && (
          <form onSubmit={handleSendOtp} className={styles.form}>
            <p
              style={{
                textAlign: "center",
                marginBottom: "20px",
                color: "#555",
              }}
            >
              Vui lòng nhập email của bạn. Chúng tôi sẽ gửi mã xác nhận (OTP) để
              đặt lại mật khẩu.
            </p>
            <div className={styles.inputGroup}>
              <input
                type="email"
                placeholder="Nhập địa chỉ Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={styles.input}
                required
              />
            </div>
            {error && <p className={styles.errorMessage}>{error}</p>}
            <button
              type="submit"
              className={styles.submitButton}
              disabled={loading}
            >
              {loading ? "Đang gửi OTP..." : "Gửi mã xác nhận"}
            </button>
          </form>
        )}

        {/* BƯỚC 2: XÁC NHẬN OTP */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className={styles.form}>
            <p
              style={{
                textAlign: "center",
                marginBottom: "20px",
                color: "#555",
              }}
            >
              Mã xác nhận đã được gửi đến <b>{email}</b>. Vui lòng kiểm tra hộp
              thư.
            </p>
            <div className={styles.inputGroup}>
              <input
                type="text"
                placeholder="Nhập mã OTP (6 số)"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className={styles.input}
                maxLength={6}
                required
              />
            </div>
            {error && <p className={styles.errorMessage}>{error}</p>}
            <button type="submit" className={styles.submitButton}>
              Xác nhận OTP
            </button>
            <div style={{ textAlign: "center", marginTop: "15px" }}>
              <span
                onClick={() => setStep(1)}
                className={styles.toggleLink}
                style={{ fontSize: "14px", cursor: "pointer" }}
              >
                Đổi địa chỉ Email
              </span>
            </div>
          </form>
        )}

        {/* BƯỚC 3: ĐẶT MẬT KHẨU MỚI */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className={styles.form}>
            <p
              style={{
                textAlign: "center",
                marginBottom: "20px",
                color: "#555",
              }}
            >
              Vui lòng nhập mật khẩu mới cho tài khoản của bạn.
            </p>
            {/* Input Mật khẩu mới có Icon ẩn/hiện */}
            <div className={styles.inputGroup} style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Mật khẩu mới"
                value={matKhauMoi}
                onChange={(e) => setMatKhauMoi(e.target.value)}
                className={styles.input}
                required
              />
              <span
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: "absolute",
                  right: "15px",
                  top: "12px",
                  cursor: "pointer",
                  color: "#666",
                }}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>

            {/* Input Xác nhận Mật khẩu mới */}
            <div className={styles.inputGroup} style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Xác nhận mật khẩu mới"
                value={xacNhanMatKhau}
                onChange={(e) => setXacNhanMatKhau(e.target.value)}
                className={styles.input}
                required
              />
            </div>

            {error && <p className={styles.errorMessage}>{error}</p>}

            <button
              type="submit"
              className={styles.submitButton}
              disabled={loading}
            >
              {loading ? "Đang xử lý..." : "Lưu mật khẩu mới"}
            </button>
          </form>
        )}

        {/* Footer */}
        <div className={styles.cardFooter}>
          <p>
            Nhớ mật khẩu rồi?{" "}
            <span
              onClick={() => router.push("/login")}
              className={styles.toggleLink}
            >
              Đăng nhập ngay
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
