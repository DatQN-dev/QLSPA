"use client";

import * as React from "react";
import styles from "../nhan_vien/nhan-vien.module.css";
import { layDanhSachNhatKy } from "src/app/services/nhatKy.service";
import {
  RotateCcw,
  ShieldAlert,
  History,
  Eye,
  Download,
} from "lucide-react";

// ============================================================================
// 1. TỪ ĐIỂN DỊCH THUẬT (MAPPER CHO NGƯỜI CHỦ SPA HIỂU)
// ============================================================================
const DICH_BANG: Record<string, string> = {
  NHAN_VIEN: "Nhân viên",
  TAI_KHOAN: "Tài khoản",
  DICH_VU: "Dịch vụ",
  LICH_HEN: "Lịch hẹn",
  KHACH_HANG: "Khách hàng",
  SU_KIEN: "Sự kiện",
  BLOG: "Bài viết",
  HOA_DON: "Hóa đơn",
};

const DICH_KEY: Record<string, string> = {
  ID: "Mã hệ thống",
  HO_TEN: "Họ và tên",
  SO_DIEN_THOAI: "Số điện thoại",
  EMAIL: "Email",
  DIA_CHI: "Địa chỉ",
  GIOI_TINH: "Giới tính",
  NOI_DUNG: "Nội dung/Ghi chú",
  TRANG_THAI: "Trạng thái",
  MA_YEU_CAU: "Mã yêu cầu",
  MA_LICH_HEN: "Mã lịch hẹn",
  NGAY_HEN: "Ngày hẹn",
  GIO_BAT_DAU: "Giờ bắt đầu",
  GIO_KET_THUC: "Giờ kết thúc",
  GIA_TIEN: "Giá tiền",
  DANG_HOAT_DONG: "Trạng thái hoạt động",
  VAI_TRO: "Vai trò",
  TEN_DICH_VU: "Tên dịch vụ",
  DA_DOC: "Trạng thái đọc",
  message: "Thông báo",
  END_REASON: "Lý do kết thúc",
  REJECT_REASON: "Lý do từ chối",
  CANCEL_REASON: "Lý do hủy",
};

// ============================================================================
// 2. HÀM XỬ LÝ LÀM ĐẸP GHI CHÚ & HÀNH ĐỘNG
// ============================================================================
const getFriendlyLogInfo = (log: any) => {
  const bang = log.BANG_TAC_DONG?.toUpperCase() || "";
  const hDong = log.HANH_DONG?.toUpperCase() || "";
  let ghiChu = log.GHI_CHU || "";

  let tagColor = { bg: "#f3f4f6", text: "#374151" }; // Mặc định (Xám)
  let hanhDongNgan = hDong;
  let doiTuong = DICH_BANG[bang] || bang;

  // Xử lý các thao tác CRUD cơ bản
  if (hDong === "CREATE") {
    hanhDongNgan = "Thêm mới";
    tagColor = { bg: "#d1fae5", text: "#065f46" }; // Xanh lá
  } else if (hDong === "UPDATE") {
    hanhDongNgan = "Cập nhật";
    tagColor = { bg: "#dbeafe", text: "#1e40af" }; // Xanh dương
  } else if (hDong === "DELETE") {
    hanhDongNgan = "Xóa";
    tagColor = { bg: "#fee2e2", text: "#991b1b" }; // Đỏ
  }

  // Xử lý các Route đặc thù (Giao tiếp nghiệp vụ)
  if (bang === "END") {
    hanhDongNgan = "Kết thúc";
    doiTuong = "Cuộc gọi tư vấn";
    tagColor = { bg: "#ffedd5", text: "#b45309" }; // Cam
    if (ghiChu.includes("Hệ thống tự động ghi nhận")) {
      ghiChu = "Hệ thống ghi nhận chuyên viên đã kết thúc cuộc gọi tư vấn với khách hàng.";
    }
  } else if (bang === "ACCEPT") {
    hanhDongNgan = "Tiếp nhận";
    doiTuong = "Cuộc gọi tư vấn";
    tagColor = { bg: "#dcfce7", text: "#166534" }; // Xanh đậm
    if (ghiChu.includes("Hệ thống tự động ghi nhận")) {
      ghiChu = "Chuyên viên đã tiếp nhận và bắt đầu cuộc gọi tư vấn.";
    }
  } else if (bang === "REJECT") {
    hanhDongNgan = "Từ chối";
    doiTuong = "Cuộc gọi tư vấn";
    tagColor = { bg: "#fee2e2", text: "#991b1b" }; // Đỏ
    if (ghiChu.includes("Hệ thống tự động ghi nhận")) {
      ghiChu = "Chuyên viên đã từ chối yêu cầu gọi tư vấn của khách hàng.";
    }
  } else if (bang === "READ") {
    hanhDongNgan = "Đã đọc";
    doiTuong = "Thông báo hệ thống";
    tagColor = { bg: "#e0e7ff", text: "#3730a3" }; // Tím nhạt
    if (ghiChu.includes("Hệ thống tự động ghi nhận")) {
      ghiChu = "Đánh dấu thông báo hệ thống đã được xem.";
    }
  } else if (bang === "CONSULT-CALLS" || bang === "CONSULT_CALL_REQUEST") {
    doiTuong = "Yêu cầu gọi tư vấn";
  }

  // Làm sạch câu ghi chú mặc định của CRUD nếu nó chứa URL kỹ thuật
  if (ghiChu.includes("Hệ thống tự động ghi nhận thao tác")) {
    ghiChu = `Ghi nhận thao tác ${hanhDongNgan.toLowerCase()} đối với ${doiTuong.toLowerCase()}.`;
  }

  return { hanhDongNgan, doiTuong, ghiChu, tagColor };
};

// ============================================================================
// 3. HÀM CHUYỂN JSON THÀNH DANH SÁCH BULLET POINT DỄ ĐỌC
// ============================================================================
const formatLogDataFriendly = (data: any) => {
  if (!data) return "Không có dữ liệu thay đổi.";
  try {
    const obj = typeof data === "string" ? JSON.parse(data) : { ...data };
    const lines = [];

    for (const key in obj) {
      // Bỏ qua các trường kỹ thuật sinh ra rác
      if (
        [
          "deletedAt",
          "deletedBy",
          "lastUpdatedBy",
          "CREATED_AT",
          "UPDATED_AT",
          "ID_TAI_KHOAN",
          "HINH_ANH",
          "ROOM_CODE",
          "PROVIDER",
          "RINGING_AT",
          "ACCEPTED_AT",
        ].includes(key)
      )
        continue;

      let val = obj[key];
      if (val === null || val === undefined || val === "") continue;

      // Dịch từ khóa
      const label = DICH_KEY[key] || key;

      // Làm đẹp giá trị
      if (typeof val === "boolean") {
        val = val ? "Có / Hoạt động" : "Không / Đã khóa";
      } else if (typeof val === "string" && val.includes("T") && val.includes("Z")) {
        // Format ISO Date
        val = new Date(val).toLocaleString("vi-VN");
      }

      // Che mật khẩu
      if (
        key.toLowerCase().includes("mat_khau") ||
        key.toLowerCase().includes("password")
      ) {
        val = "******** (Đã mã hóa bảo mật)";
      }

      lines.push(`• ${label}: ${val}`);
    }

    return lines.length > 0 ? lines.join("\n") : "Không có thay đổi dữ liệu đáng kể.";
  } catch (error) {
    return "Không có dữ liệu.";
  }
};

// ============================================================================
// COMPONENT CHÍNH
// ============================================================================
export default function PageNhatKy() {
  const [ds, setDs] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const [totalItems, setTotalItems] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isShowingAll, setIsShowingAll] = React.useState(false);
  const LIMIT = 10;

  const [selectedLog, setSelectedLog] = React.useState<any>(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = React.useState(false);

  React.useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      const user = JSON.parse(userStr);
      if (user?.VAI_TRO === "super_admin") setIsSuperAdmin(true);
    }
  }, []);

  const fetchData = React.useCallback(
    async (p = page, isGetAll = false) => {
      setLoading(true);
      try {
        const res = await layDanhSachNhatKy(p, LIMIT, isGetAll);
        setDs(res.data || []);
        setTotalItems(res.meta.totalItems);
        setTotalPages(res.meta.totalPages);
        setIsShowingAll(isGetAll);
        if (!isGetAll) setPage(p);
      } catch (error) {
        console.error("Lỗi tải nhật ký:", error);
      } finally {
        setLoading(false);
      }
    },
    [page],
  );

  React.useEffect(() => {
    if (isSuperAdmin) fetchData();
  }, [fetchData, isSuperAdmin]);

  const openDetail = (log: any) => {
    setSelectedLog(log);
    setIsModalOpen(true);
  };

  if (!isSuperAdmin) {
    return (
      <div style={{ textAlign: "center", marginTop: "100px", color: "#ef4444" }}>
        <ShieldAlert size={64} style={{ marginBottom: "20px", margin: "0 auto" }} />
        <h1>TRUY CẬP BỊ TỪ CHỐI</h1>
        <p>Chỉ Super Admin mới có quyền xem lịch sử hệ thống.</p>
      </div>
    );
  }

  return (
    <div className={styles["kh-page"]}>
      <div className={styles["kh-flat"]}>
        <div className={styles["kh-header"]}>
          <h1 className={styles["kh-title"]}>
            <History size={28} style={{ marginRight: "10px", marginBottom: "-5px" }} />
            Nhật ký hoạt động hệ thống
          </h1>
        </div>

        <div className={styles["kh-section"]}>
          <div className={styles["kh-toolbar"]} style={{ display: "flex", gap: "10px" }}>
            <button
              className={`${styles["kh-btn"]} ${styles["kh-btn-soft"]}`}
              onClick={() => fetchData(1, false)}
            >
              <RotateCcw size={18} style={{ marginRight: "5px" }} /> Làm mới danh sách
            </button>
            <button
              className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
              onClick={() => fetchData(1, true)}
              disabled={loading || isShowingAll}
            >
              <Download size={18} style={{ marginRight: "5px" }} />
              {isShowingAll ? "Đang hiển thị tất cả" : "Tải toàn bộ dữ liệu"}
            </button>
            {isShowingAll && (
              <span style={{ alignSelf: "center", color: "#6b7280", fontSize: "14px" }}>
                Đang hiển thị {totalItems} bản ghi.
              </span>
            )}
          </div>

          <div className={styles["kh-table-wrap"]}>
            <table className={styles["kh-table"]}>
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Người thực hiện</th>
                  <th>Hành động</th>
                  <th>Đối tượng (Bảng)</th>
                  <th>Mô tả hoạt động</th>
                  <th style={{ textAlign: "center" }}>Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className={styles["kh-empty"]}>
                      Đang truy xuất dữ liệu...
                    </td>
                  </tr>
                ) : ds.length === 0 ? (
                  <tr>
                    <td colSpan={6} className={styles["kh-empty"]}>
                      Chưa có dữ liệu nhật ký.
                    </td>
                  </tr>
                ) : (
                  ds.map((log: any) => {
                    const info = getFriendlyLogInfo(log);
                    return (
                      <tr key={log.ID}>
                        <td style={{ whiteSpace: "nowrap" }}>
                          {new Date(log.CREATED_AT).toLocaleString("vi-VN")}
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column" }}>
                            <span style={{ fontWeight: 600 }}>
                              {log.TAI_KHOAN?.HO_TEN || "Hệ thống"}
                            </span>
                            <span style={{ fontSize: "12px", color: "#6b7280" }}>
                              {log.TAI_KHOAN?.EMAIL || ""}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span
                            style={{
                              padding: "4px 8px",
                              borderRadius: "4px",
                              fontSize: "12px",
                              fontWeight: "bold",
                              backgroundColor: info.tagColor.bg,
                              color: info.tagColor.text,
                            }}
                          >
                            {info.hanhDongNgan}
                          </span>
                        </td>
                        <td>
                          <strong>{info.doiTuong}</strong>
                        </td>
                        <td>{info.ghiChu}</td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            className={styles["kh-btn-icon"]}
                            onClick={() => openDetail(log)}
                            title="Xem thay đổi dữ liệu"
                          >
                            <Eye size={18} color="#3b82f6" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!isShowingAll && totalPages > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                marginTop: "20px",
                gap: "10px",
              }}
            >
              <button
                disabled={page === 1}
                onClick={() => fetchData(page - 1)}
                className={styles["kh-btn"]}
              >
                Trang trước
              </button>
              <span style={{ alignSelf: "center", fontWeight: "bold" }}>
                Trang {page} / {totalPages}
              </span>
              <button
                disabled={page === totalPages}
                onClick={() => fetchData(page + 1)}
                className={styles["kh-btn"]}
              >
                Trang sau
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================================ */}
      {/* MODAL CHI TIẾT ĐÃ ĐƯỢC LÀM ĐẸP (KHÔNG CÒN JSON) */}
      {/* ============================================================================ */}
      {isModalOpen && selectedLog && (
        <div className={styles["kh-modal-overlay"]}>
          <div className={styles["kh-modal"]} style={{ maxWidth: "850px", width: "90%" }}>
            <div className={styles["kh-modal-header"]}>
              <div className={styles["kh-modal-title"]}>Hồ sơ thay đổi hệ thống</div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ border: "none", background: "none", fontSize: "20px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: "20px", maxHeight: "70vh", overflowY: "auto" }}>
              {(() => {
                const info = getFriendlyLogInfo(selectedLog);
                return (
                  <div
                    style={{
                      marginBottom: "20px",
                      padding: "15px",
                      backgroundColor: "#f8fafc",
                      borderRadius: "8px",
                      borderLeft: "4px solid #3b82f6",
                      fontSize: "15px",
                    }}
                  >
                    <p style={{ margin: "0 0 8px 0" }}>
                      <strong>Người thực hiện:</strong>{" "}
                      {selectedLog.TAI_KHOAN?.HO_TEN || "Hệ thống"} ({selectedLog.TAI_KHOAN?.EMAIL || "N/A"})
                    </p>
                    <p style={{ margin: "0 0 8px 0" }}>
                      <strong>Thao tác:</strong>{" "}
                      <span style={{ color: "#2563eb", fontWeight: "bold" }}>
                        {info.hanhDongNgan}
                      </span>{" "}
                      đối với dữ liệu <strong>{info.doiTuong}</strong>
                    </p>
                    <p style={{ margin: 0 }}>
                      <strong>Ghi chú:</strong> {info.ghiChu}
                    </p>
                  </div>
                );
              })()}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                {/* CỘT DỮ LIỆU CŨ */}
                <div>
                  <h4
                    style={{
                      color: "#ef4444",
                      marginBottom: "10px",
                      borderBottom: "2px solid #fecdd3",
                      paddingBottom: "5px",
                    }}
                  >
                    Dữ liệu trước khi đổi
                  </h4>
                  <div
                    style={{
                      backgroundColor: "#fff1f2",
                      padding: "15px",
                      borderRadius: "8px",
                      fontSize: "14px",
                      fontFamily: "Arial, sans-serif",
                      whiteSpace: "pre-wrap",
                      wordWrap: "break-word",
                      lineHeight: "1.7",
                      minHeight: "150px",
                      border: "1px solid #ffe4e6",
                    }}
                  >
                    {formatLogDataFriendly(selectedLog.DU_LIEU_CU)}
                  </div>
                </div>

                {/* CỘT DỮ LIỆU MỚI */}
                <div>
                  <h4
                    style={{
                      color: "#10b981",
                      marginBottom: "10px",
                      borderBottom: "2px solid #d1fae5",
                      paddingBottom: "5px",
                    }}
                  >
                    Dữ liệu sau khi đổi
                  </h4>
                  <div
                    style={{
                      backgroundColor: "#f0fdf4",
                      padding: "15px",
                      borderRadius: "8px",
                      fontSize: "14px",
                      fontFamily: "Arial, sans-serif",
                      whiteSpace: "pre-wrap",
                      wordWrap: "break-word",
                      lineHeight: "1.7",
                      minHeight: "150px",
                      border: "1px solid #dcfce7",
                    }}
                  >
                    {formatLogDataFriendly(selectedLog.DU_LIEU_MOI)}
                  </div>
                </div>
              </div>
            </div>

            <div className={styles["kh-modal-actions"]}>
              <button
                className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                onClick={() => setIsModalOpen(false)}
              >
                Đóng lại
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}