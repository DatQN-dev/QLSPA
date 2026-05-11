"use client";

import { useEffect, useState, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  CalendarDays,
  LogOut,
  Camera,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
} from "lucide-react";
import styles from "./profile.module.css";

const API_URL = "http://localhost:3000";

export default function QuanLyTaiKhoan() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("thong-tin");
  const [isUpdating, setIsUpdating] = useState(false);
  const [isLoadingLichSu, setIsLoadingLichSu] = useState(false);

  // State quản lý giá trị input form
  const [hoTen, setHoTen] = useState("");
  const [email, setEmail] = useState("");
  const [sdt, setSdt] = useState("");

  // State quản lý tải ảnh
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // State lịch sử đặt hẹn thực tế từ Backend
  const [lichSu, setLichSu] = useState<any[]>([]);

  useEffect(() => {
    // 1. Kiểm tra đăng nhập
    const storedUser = localStorage.getItem("user");
    if (!storedUser) {
      router.push("/login");
      return;
    }
    const userData = JSON.parse(storedUser);
    setUser(userData);

    // 2. Điền thông tin đã có
    setHoTen(userData?.hoTen || userData?.HO_TEN || "");
    setEmail(userData?.email || userData?.EMAIL || "");
    setSdt(userData?.soDienThoai || userData?.SO_DIEN_THOAI || "");
    setPreviewImage(userData?.hinhAnh || userData?.HINH_ANH || null);

    // 3. Gọi API lấy lịch sử đặt hẹn của user này
    fetchLichSuDatHen(
      userData.KHACH_HANG_ID ||
        userData.KHACH_HANG?.ID ||
        userData.ID ||
        userData.id,
    );
  }, [router]);

  // HÀM LẤY LỊCH SỬ ĐẶT HẸN TỪ BACKEND
  const fetchLichSuDatHen = async (khachHangId: number) => {
    if (!khachHangId) return;
    setIsLoadingLichSu(true);
    try {
      const res = await fetch(
        `${API_URL}/lich-hen/paginate?khachHangId=${khachHangId}&limit=50`,
      );
      if (res.ok) {
        const json = await res.json();
        const data = json.data?.data || json.data || json || [];
        setLichSu(data);
      }
    } catch (error) {
      console.error("Lỗi lấy lịch sử đặt hẹn:", error);
    } finally {
      setIsLoadingLichSu(false);
    }
  };

  // Xử lý khi người dùng chọn ảnh mới
  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedImage(file);

      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Xử lý cập nhật thông tin cá nhân
  // Xử lý cập nhật thông tin cá nhân
  const handleUpdateProfile = async () => {
    const userId = user?.ID || user?.id;
    if (!userId) return;

    // --- SỬA ĐÚNG CHỖ NÀY ---
    // Vì trang Login lưu token ra một key riêng tên là "token", ta gọi nó lên:
    const token = localStorage.getItem("token") || "";

    try {
      setIsUpdating(true);
      const res = await fetch(`${API_URL}/auth/update-profile`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`, // Gắn token chuẩn vào đây
        },
        body: JSON.stringify({
          id: userId,
          hoTen: hoTen,
          email: email,
          soDienThoai: sdt,
          hinhAnh: previewImage,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Có lỗi xảy ra khi cập nhật thông tin!");
        return;
      }

      // Cập nhật lại localStorage và State (Chỉ cập nhật user, token giữ nguyên bên ngoài)
      const updatedUser = data.data?.user || data.user || data;
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);

      // Kích hoạt event cho Header cập nhật avatar ngay lập tức
      window.dispatchEvent(new Event("profileUpdated"));

      alert("Cập nhật thông tin thành công!");
      setSelectedImage(null);
    } catch (error) {
      console.error(error);
      alert("Không thể kết nối tới server. Vui lòng thử lại sau!");
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "HOAN_THANH":
      case "Đã hoàn thành":
        return (
          <span className={`${styles.badge} ${styles.badgeSuccess}`}>
            Đã hoàn thành
          </span>
        );
      case "HUY":
      case "Đã huỷ":
        return (
          <span className={`${styles.badge} ${styles.badgeCancel}`}>
            Đã hủy
          </span>
        );
      default:
        return (
          <span className={`${styles.badge} ${styles.badgePending}`}>
            Chờ xác nhận
          </span>
        );
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "--/--/----";
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString("vi-VN");
  };

  if (!user) return <div className={styles.loading}>Đang tải dữ liệu...</div>;

  return (
    <div className={styles.container}>
      {/* SIDEBAR TÀI KHOẢN */}
      <div className={styles.sidebar}>
        <div className={styles.avatar}>
          <div className={styles.avatarPlaceholder}>
            {previewImage ? (
              <img
                src={previewImage}
                alt="Avatar"
                className={styles.avatarImage}
              />
            ) : (
              (hoTen || user?.HO_TEN || user?.TEN_DANG_NHAP || "U")
                .charAt(0)
                .toUpperCase()
            )}
          </div>
          <h3>{hoTen || user?.HO_TEN || user?.TEN_DANG_NHAP}</h3>

          <div className={styles.imageUpload}>
            <input
              type="file"
              id="hinhAnh"
              accept="image/*"
              onChange={handleImageChange}
              className={styles.fileInput}
            />
            <label htmlFor="hinhAnh" className={styles.fileLabel}>
              <Camera
                size={14}
                style={{
                  display: "inline",
                  marginRight: "6px",
                  marginBottom: "-2px",
                }}
              />
              {previewImage ? "Đổi ảnh đại diện" : "Tải ảnh lên"}
            </label>
          </div>
        </div>

        <ul className={styles.menu}>
          <li
            className={activeTab === "thong-tin" ? styles.active : ""}
            onClick={() => setActiveTab("thong-tin")}
          >
            <User size={20} /> Thông tin cá nhân
          </li>
          <li
            className={activeTab === "lich-su" ? styles.active : ""}
            onClick={() => setActiveTab("lich-su")}
          >
            <CalendarDays size={20} /> Lịch sử đặt hẹn
          </li>
          <li className={styles.menuExit} onClick={() => router.push("/")}>
            <LogOut size={20} /> Thoát về trang chủ
          </li>
        </ul>
      </div>

      {/* KHUNG NỘI DUNG CHÍNH */}
      <div className={styles.mainContent}>
        {/* TAB 1: THÔNG TIN CÁ NHÂN */}
        {activeTab === "thong-tin" && (
          <div className={styles.card}>
            <h2>
              <User color="#db2777" /> Thông tin cá nhân
            </h2>
            <form className={styles.form}>
              <div className={styles.formGroup}>
                <label>Tên đăng nhập</label>
                <input type="text" value={user?.TEN_DANG_NHAP || ""} disabled />
              </div>

              <div className={styles.formGroup}>
                <label>Họ và tên</label>
                <input
                  type="text"
                  value={hoTen}
                  onChange={(e) => setHoTen(e.target.value)}
                  placeholder="Nhập họ và tên đầy đủ"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Số điện thoại</label>
                <input
                  type="text"
                  value={sdt}
                  onChange={(e) => setSdt(e.target.value)}
                  placeholder="Nhập số điện thoại"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Địa chỉ Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Nhập địa chỉ email"
                />
              </div>

              <button
                type="button"
                className={styles.btnSave}
                onClick={handleUpdateProfile}
                disabled={isUpdating}
                style={{ opacity: isUpdating ? 0.7 : 1 }}
              >
                {isUpdating ? "Đang lưu thay đổi..." : "Cập nhật thông tin"}
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: LỊCH SỬ ĐẶT HẸN */}
        {activeTab === "lich-su" && (
          <div className={styles.card}>
            <h2>
              <CalendarDays color="#db2777" /> Lịch sử đặt hẹn của bạn
            </h2>

            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Mã Lịch</th>
                    <th>Dịch vụ</th>
                    <th>Thời gian hẹn</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingLichSu ? (
                    <tr>
                      <td colSpan={4} className={styles.emptyState}>
                        <Clock className={styles.spin} size={30} /> Đang tải
                        lịch hẹn...
                      </td>
                    </tr>
                  ) : lichSu.length === 0 ? (
                    <tr>
                      <td colSpan={4} className={styles.emptyState}>
                        <FileText size={40} color="#fbcfe8" />
                        Bạn chưa có lịch hẹn nào.
                      </td>
                    </tr>
                  ) : (
                    lichSu.map((item, index) => (
                      <tr key={item.ID || index}>
                        <td style={{ fontWeight: "bold", color: "#831843" }}>
                          {item.MA_LICH_HEN || `#${item.ID}`}
                        </td>
                        <td>{item.DICH_VU?.TEN_DICH_VU || "Dịch vụ Spa"}</td>
                        <td>
                          {formatDate(item.NGAY_HEN)}
                          {item.GIO_BAT_DAU ? ` - ${item.GIO_BAT_DAU}` : ""}
                        </td>
                        <td>{getStatusBadge(item.TRANG_THAI)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
