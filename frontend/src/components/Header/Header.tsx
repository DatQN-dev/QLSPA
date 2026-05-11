"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FiLock, FiMenu, FiUser, FiLogOut, FiX } from "react-icons/fi";
import "./Header.css";

interface NavItem {
  label: string;
  href: string;
}

interface HeaderProps {
  hasTopbar?: boolean;
}

const nav: NavItem[] = [
  { label: "Giới Thiệu", href: "/gioi-thieu" },
  { label: "Dịch Vụ", href: "/dich-vu" },
  { label: "Chuyên Viên", href: "/chuyen-vien" },
  { label: "Sự Kiện", href: "/su-kien" },
  { label: "Blogs", href: "/blog" },
  { label: "Liên Hệ", href: "/lien-he" },
  { label: "Đặt Lịch", href: "/dat-lich" },
];

export default function Header({ hasTopbar = true }: HeaderProps) {
  const [isSticky, setIsSticky] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<any>(null); // Chỉ lưu nếu là Khách hàng
  const pathname = usePathname();
  const router = useRouter();
  const isHomePage = pathname === "/";

  // Tự động đóng menu mobile khi chuyển trang
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Khóa scroll body khi menu mobile mở
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    const handleScroll = () => {
      setIsSticky(window.scrollY > 50);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll);

    // LOGIC CHỐT CHẶN PHÂN QUYỀN TRANG CHỦ
    const checkUser = () => {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);
          const role = (parsedUser.VAI_TRO || parsedUser.role || "")
            .toLowerCase()
            .trim();

          // CHỈ CHẤP NHẬN HIỂN THỊ NẾU LÀ KHÁCH HÀNG (user)
          if (role === "user") {
            setUser(parsedUser);
          } else {
            // Nếu là Admin, Super Admin, Staff -> Coi như chưa đăng nhập ở trang này
            setUser(null);
          }
        } catch (e) {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    };

    checkUser();

    // Đồng bộ khi tab khác đăng nhập hoặc thay đổi storage
    window.addEventListener("storage", checkUser);
    window.addEventListener("loginSuccess", checkUser);
    window.addEventListener("profileUpdated", checkUser);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("storage", checkUser);
      window.removeEventListener("loginSuccess", checkUser);
      window.removeEventListener("profileUpdated", checkUser);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setMobileOpen(false);
    // Khi khách hàng logout, đẩy về login hoặc reload lại trang
    window.location.href = "/login";
  };

  return (
    <>
      <header
        className={[
          "header",
          hasTopbar ? "header--has-topbar" : "",
          isSticky ? "header--sticky" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="header__container">
          <div className="header__wrap">
            <Link href={isHomePage ? "#hero" : "/#hero"} className="header__logo">
              Spa<span>New</span>
            </Link>

            <nav className="header__nav">
              {nav.map((item) => (
                <Link key={item.label} href={item.href}>
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="header__cta">
              <Link href="/dat-lich" className="header__btn">
                Đặt Lịch Ngay
              </Link>

              {/* HIỂN THỊ THEO BIẾN USER ĐÃ LỌC VAI TRÒ */}
              {user ? (
                <div className="header__user-group">
                  <Link href="/quan-ly-tai-khoan" className="header__user-btn">
                    <span
                      className="user-icon"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "32px",
                        height: "32px",
                        overflow: "hidden",
                        borderRadius: "4px", // Vuông vức theo ý bạn
                        backgroundColor: "#f3f4f6",
                        border: "1px solid #d1d5db",
                      }}
                    >
                      {user.HINH_ANH ? (
                        <img
                          src={user.HINH_ANH}
                          alt="Avatar"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      ) : (
                        <FiUser size={18} />
                      )}
                    </span>
                    <span
                      className="user-name"
                      style={{ textTransform: "capitalize" }}
                    >
                      {user.HO_TEN?.trim().split(" ").pop()}
                    </span>
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="header__logout-btn"
                    title="Đăng xuất"
                  >
                    <FiLogOut size={18} />
                  </button>
                </div>
              ) : (
                // NẾU LÀ ADMIN HOẶC CHƯA LOGIN -> CHỈ HIỆN ICON KHÓA/LOGIN
                <Link href="/login" className="header__lock" aria-label="Login">
                  <FiLock />
                </Link>
              )}

              <button
                className="header__mobile-toggle"
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Mở menu"
              >
                <FiMenu />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ===== MOBILE DRAWER MENU ===== */}
      <div
        className={`header__mobile-overlay ${mobileOpen ? "is-open" : ""}`}
        onClick={() => setMobileOpen(false)}
      />
      <div className={`header__mobile-drawer ${mobileOpen ? "is-open" : ""}`}>
        <div className="header__mobile-drawer-head">
          <Link
            href={isHomePage ? "#hero" : "/#hero"}
            className="header__mobile-drawer-logo"
            onClick={() => setMobileOpen(false)}
          >
            Spa<span>New</span>
          </Link>
          <button
            className="header__mobile-drawer-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Đóng menu"
          >
            <FiX />
          </button>
        </div>

        <nav className="header__mobile-drawer-nav">
          {nav.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={pathname === item.href ? "active" : ""}
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header__mobile-drawer-footer">
          <Link
            href="/dat-lich"
            className="header__mobile-drawer-cta"
            onClick={() => setMobileOpen(false)}
          >
            Đặt Lịch Ngay
          </Link>

          {user ? (
            <div className="header__mobile-drawer-user">
              <Link
                href="/quan-ly-tai-khoan"
                className="header__mobile-drawer-user-link"
                onClick={() => setMobileOpen(false)}
              >
                <span className="header__mobile-drawer-avatar">
                  {user.HINH_ANH ? (
                    <img src={user.HINH_ANH} alt="Avatar" />
                  ) : (
                    <FiUser size={18} />
                  )}
                </span>
                <span style={{ textTransform: "capitalize" }}>
                  {user.HO_TEN || "Tài khoản"}
                </span>
              </Link>
              <button
                onClick={handleLogout}
                className="header__mobile-drawer-logout"
              >
                <FiLogOut size={16} />
                <span>Đăng xuất</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="header__mobile-drawer-login"
              onClick={() => setMobileOpen(false)}
            >
              <FiLock size={16} />
              <span>Đăng nhập</span>
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
