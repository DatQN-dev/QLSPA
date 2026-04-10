"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./login.module.css";

export default function AuthPage() {
  const router = useRouter();
  const [isLoginView, setIsLoginView] = useState(true);
  const [taiKhoan, setTaiKhoan] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [email, setEmail] = useState("");
  const [xacNhanMatKhau, setXacNhanMatKhau] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const toggleView = () => {
    setIsLoginView(!isLoginView);
    setError(null);
    setSuccessMessage(null);
    setTaiKhoan("");
    setMatKhau("");
    setEmail("");
    setXacNhanMatKhau("");
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    if (!isLoginView && matKhau !== xacNhanMatKhau) {
      setError("Mật khẩu xác nhận không khớp!");
      setLoading(false);
      return;
    }

    try {
      const endpoint = isLoginView ? "/auth/login" : "/auth/register";
      const bodyData = isLoginView
        ? { tenDangNhap: taiKhoan.trim(), matKhau }
        : { tenDangNhap: taiKhoan.trim(), matKhau, email: email.trim() };

      const res = await fetch(`http://localhost:3000${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyData),
      });

      const data = await res.json();

      if (!res.ok) {
        const msg = Array.isArray(data.message)
          ? data.message[0]
          : data.message;
        setError(
          msg || (isLoginView ? "Đăng nhập thất bại" : "Đăng ký thất bại"),
        );
        setLoading(false);
        return;
      }

      if (isLoginView) {
        const token = data.data?.token;
        const user = data.data?.user;

        if (token && user) {
          // 1. Lưu vào máy
          localStorage.setItem("token", token);
          localStorage.setItem("user", JSON.stringify(user));

          // 2. Thông báo cho các thành phần khác
          window.dispatchEvent(new Event("storage"));

          // 3. KIỂM TRA QUYỀN TRƯỚC KHI ĐI
          const role = (user.VAI_TRO || "").toLowerCase().trim();

          if (role === "admin" || role === "super_admin" || role === "staff") {
            // Dùng href thay vì router.push để tránh kẹt cache layout
            window.location.href = "/admin";
          } else {
            window.location.href = "/";
          }
        } else {
          setError("Dữ liệu phản hồi từ Server không hợp lệ.");
        }
      } else {
        setSuccessMessage(data.message || "Đăng ký tài khoản thành công!");
      }
    } catch (err) {
      setError("Không thể kết nối tới máy chủ");
    } finally {
      setLoading(false);
    }
  };

  const goToLoginAfterSuccess = () => {
    setSuccessMessage(null);
    setIsLoginView(true);
    setMatKhau("");
  };

  return (
    <div className={styles.container}>
      <div className={styles.authCard}>
        <div className={styles.cardHeader}>
          <div className={styles.logoInfo}>
            <span className={styles.icon}>🚀</span>
            <span className={styles.companyName}>Spa & Thẩm Mỹ</span>
          </div>
          <div className={styles.viewTitle}>
            {successMessage
              ? "Thành công"
              : isLoginView
                ? "Đăng nhập"
                : "Đăng ký tài khoản"}
          </div>
        </div>

        {successMessage ? (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div
              style={{
                fontSize: "3rem",
                marginBottom: "15px",
                color: "#10b981",
              }}
            >
              ✅
            </div>
            <h3 style={{ marginBottom: "10px", color: "#111827" }}>
              Tuyệt vời!
            </h3>
            <p style={{ marginBottom: "25px", color: "#4b5563" }}>
              {successMessage}
            </p>
            <button
              onClick={goToLoginAfterSuccess}
              className={styles.submitButton}
            >
              Quay lại Đăng nhập
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.inputGroup}>
                <input
                  type="text"
                  placeholder={
                    isLoginView ? "Tên đăng nhập / Email" : "Tên đăng nhập"
                  }
                  value={taiKhoan}
                  onChange={(e) => setTaiKhoan(e.target.value)}
                  className={styles.input}
                  required
                />
              </div>

              {!isLoginView && (
                <div className={styles.inputGroup}>
                  <input
                    type="email"
                    placeholder="Địa chỉ Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={styles.input}
                    required
                  />
                </div>
              )}

              <div
                className={styles.inputGroup}
                style={{ position: "relative" }}
              >
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Mật khẩu"
                  value={matKhau}
                  onChange={(e) => setMatKhau(e.target.value)}
                  className={styles.input}
                  required
                  style={{ paddingRight: "40px" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>

              {!isLoginView && (
                <div
                  className={styles.inputGroup}
                  style={{ position: "relative" }}
                >
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Xác nhận mật khẩu"
                    value={xacNhanMatKhau}
                    onChange={(e) => setXacNhanMatKhau(e.target.value)}
                    className={styles.input}
                    required
                    style={{ paddingRight: "40px" }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    {showConfirmPassword ? "🙈" : "👁️"}
                  </button>
                </div>
              )}

              <div
                className={
                  isLoginView ? styles.optionsRow : styles.optionsRight
                }
              >
                {isLoginView && (
                  <label className={styles.rememberMe}>
                    <input type="checkbox" />
                    <span>Ghi nhớ tôi</span>
                  </label>
                )}
                {isLoginView && (
                  <button
                    type="button"
                    onClick={() => router.push("/forgot-password")}
                    className={styles.textLink}
                  >
                    Quên mật khẩu?
                  </button>
                )}
              </div>

              {error && <p className={styles.errorMessage}>{error}</p>}

              <button
                type="submit"
                className={styles.submitButton}
                disabled={loading}
              >
                {loading
                  ? "Đang xử lý..."
                  : isLoginView
                    ? "Đăng nhập"
                    : "Đăng ký ngay"}
              </button>
            </form>

            <div className={styles.cardFooter}>
              {isLoginView ? (
                <p>
                  Chưa có tài khoản?{" "}
                  <span onClick={toggleView} className={styles.toggleLink}>
                    Đăng ký
                  </span>
                </p>
              ) : (
                <p>
                  Đã có tài khoản?{" "}
                  <span onClick={toggleView} className={styles.toggleLink}>
                    Đăng nhập
                  </span>
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
