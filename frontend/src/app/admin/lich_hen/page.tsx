"use client";

import * as React from "react";
import styles from "./lich-hen.module.css";
// Bổ sung ReceiptText từ lucide-react
import { RotateCcw, Trash2, Pencil, ReceiptText } from "lucide-react";
// Bổ sung useRouter để chuyển trang
import { useRouter } from "next/navigation";

import { LichHen } from "src/app/types/lichHen";
import { KhachHang } from "src/app/types/khachHang";
import { NhanVien } from "src/app/types/nhanVien";
import { DichVu } from "src/app/types/dichVu";
import { LoaiDichVu } from "src/app/types/loaiDichVu";

import {
  capNhatLichHen,
  layDanhSachLichHen,
  taoLichHen,
  xoaLichHen,
} from "src/app/services/lichHen.service";
import { layDanhSachKhachHang } from "src/app/services/khachHang.service";
import { layDanhSachNhanVien } from "src/app/services/nhanVien.service";
import { layDanhSachDichVu } from "src/app/services/dichVu.service";
import { layDanhSachLoaiDichVu } from "src/app/services/loaiDichVu.service";

// --- CẬP NHẬT TYPE TRẠNG THÁI CHUẨN ---
type TrangThaiUI =
  | "PENDING"
  | "DEPOSITED"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED";

type FormState = {
  ID?: number;
  KHACH_HANG_ID: string;
  NHAN_VIEN_ID: string;
  LOAI_DICH_VU_ID: string;
  DICH_VU_ID: string;
  NGAY_HEN: string;
  GIO_BAT_DAU: string;
  GIO_KET_THUC: string;
  TRANG_THAI: TrangThaiUI;
  GHI_CHU: string;
};

const emptyForm: FormState = {
  KHACH_HANG_ID: "",
  NHAN_VIEN_ID: "",
  LOAI_DICH_VU_ID: "",
  DICH_VU_ID: "",
  NGAY_HEN: "",
  GIO_BAT_DAU: "",
  GIO_KET_THUC: "",
  TRANG_THAI: "PENDING",
  GHI_CHU: "",
};

function tinhGioKetThuc(gioBatDau: string, thoiLuongPhut: number): string {
  if (!gioBatDau || !thoiLuongPhut) return "";
  const [hours, minutes] = gioBatDau.split(":").map(Number);
  if (isNaN(hours) || isNaN(minutes)) return "";

  const date = new Date();
  date.setHours(hours, minutes + thoiLuongPhut, 0, 0);

  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function formatCurrency(value?: number | string | null) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "0 VNĐ";
  return `${num.toLocaleString("vi-VN")} VNĐ`;
}

function formatDate(value?: string | Date | null) {
  if (!value) return "Chưa cập nhật";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Chưa cập nhật";
  return d.toLocaleDateString("vi-VN");
}

function formatDateInput(value?: string | Date | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

// --- HÀM DỊCH TRẠNG THÁI ---
function trangThaiToText(v?: string) {
  switch (v) {
    case "PENDING":
      return "Chưa xác nhận";
    case "DEPOSITED":
      return "Đã đặt cọc";
    case "CONFIRMED":
      return "Đã xác nhận";
    case "COMPLETED":
      return "Đã hoàn thành";
    case "CANCELLED":
      return "Đã hủy";
    default:
      return "Chưa xác nhận";
  }
}

// --- HÀM TẠO MÀU SẮC CHO HUY HIỆU (BADGE) TRẠNG THÁI ---
function getStatusBadgeStyle(status?: string) {
  switch (status) {
    case "COMPLETED":
      return { bg: "#e6f4ea", text: "#1e8e3e", border: "#bce4c6" }; // Xanh lá
    case "CONFIRMED":
      return { bg: "#e6f7ff", text: "#1890ff", border: "#91d5ff" }; // Xanh dương
    case "DEPOSITED":
      return { bg: "#f9f0ff", text: "#722ed1", border: "#d3adf7" }; // Tím nổi bật
    case "CANCELLED":
      return { bg: "#fce8e6", text: "#d93025", border: "#f5c2c7" }; // Đỏ
    case "PENDING":
    default:
      return { bg: "#fff3e0", text: "#e65100", border: "#ffd591" }; // Cam
  }
}

function extractArray<T>(response: unknown): T[] {
  const res = response as
    | T[]
    | { data?: T[] | { data?: T[] } }
    | null
    | undefined;

  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
}

function extractMeta(response: unknown) {
  const res = response as
    | {
        meta?: Record<string, unknown>;
        data?: {
          meta?: Record<string, unknown>;
          data?: {
            meta?: Record<string, unknown>;
          };
        };
      }
    | null
    | undefined;

  return res?.meta ?? res?.data?.meta ?? res?.data?.data?.meta ?? {};
}

export default function PageLichHen() {
  const LIMIT = 5;
  const router = useRouter(); // Khởi tạo router

  const [ds, setDs] = React.useState<LichHen[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [mutating, setMutating] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  const [dsKhachHang, setDsKhachHang] = React.useState<KhachHang[]>([]);
  const [dsNhanVien, setDsNhanVien] = React.useState<NhanVien[]>([]);
  const [dsDichVu, setDsDichVu] = React.useState<DichVu[]>([]);
  const [dsLoaiDichVu, setDsLoaiDichVu] = React.useState<LoaiDichVu[]>([]);

  const [q, setQ] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [totalItems, setTotalItems] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);

  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [mode, setMode] = React.useState<"create" | "edit">("create");
  const [form, setForm] = React.useState<FormState>(emptyForm);

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<LichHen | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);

  // State lưu danh sách nhân viên khả dụng từ API chống trùng lịch
  const [availableStaff, setAvailableStaff] = React.useState<
    { ID: number; HO_TEN: string; DANG_BAN: boolean }[] | null
  >(null);

  const dichVuDaLoc = React.useMemo(() => {
    if (!form.LOAI_DICH_VU_ID) return [];

    return dsDichVu.filter((dv) => {
      const isMatchLoai = String(dv.LOAI_DICH_VU_ID) === form.LOAI_DICH_VU_ID;
      const isActive = dv.DANG_HOAT_DONG === true;
      return isMatchLoai && isActive;
    });
  }, [dsDichVu, form.LOAI_DICH_VU_ID]);

  const fetchData = React.useCallback(
    async (pageToLoad = page, keyword = q.trim()) => {
      setLoading(true);
      setErr(null);

      try {
        const response = await layDanhSachLichHen(pageToLoad, LIMIT, keyword);
        const items = extractArray<LichHen>(response);
        const meta = extractMeta(response) as {
          totalItems?: number;
          total?: number;
          count?: number;
          currentPage?: number;
          page?: number;
          totalPages?: number;
          lastPage?: number;
        };

        const safeTotalItems =
          meta.totalItems ?? meta.total ?? meta.count ?? items.length;

        const safeCurrentPage = meta.currentPage ?? meta.page ?? pageToLoad;

        const safeTotalPages =
          meta.totalPages ??
          meta.lastPage ??
          Math.max(1, Math.ceil((safeTotalItems || 0) / LIMIT));

        setDs(items);
        setTotalItems(safeTotalItems || 0);
        setTotalPages(safeTotalPages || 1);
        setPage(safeCurrentPage || 1);
      } catch (e) {
        console.error("Lỗi tải dữ liệu lịch hẹn:", e);
        setErr("Lỗi tải dữ liệu. Vui lòng kiểm tra API.");
        setDs([]);
        setTotalItems(0);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    },
    [page, q],
  );

  const fetchComboboxData = React.useCallback(async () => {
    try {
      const PAGE_ALL = 1;
      const LIMIT_ALL = 1000;

      const [khRes, nvRes, dvRes, ldvRes] = await Promise.all([
        layDanhSachKhachHang(PAGE_ALL, LIMIT_ALL),
        layDanhSachNhanVien(PAGE_ALL, LIMIT_ALL),
        layDanhSachDichVu(PAGE_ALL, LIMIT_ALL),
        layDanhSachLoaiDichVu(PAGE_ALL, LIMIT_ALL),
      ]);

      setDsKhachHang(extractArray<KhachHang>(khRes));
      setDsNhanVien(extractArray<NhanVien>(nvRes));
      setDsDichVu(extractArray<DichVu>(dvRes));
      setDsLoaiDichVu(extractArray<LoaiDichVu>(ldvRes));
    } catch (e) {
      console.error("Lỗi tải dữ liệu combobox:", e);
    }
  }, []);

  React.useEffect(() => {
    fetchData(page);
  }, [page, fetchData]);

  React.useEffect(() => {
    fetchComboboxData();
  }, [fetchComboboxData]);

  React.useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(null), 3000);
    return () => clearTimeout(timer);
  }, [success]);

  // Fetch danh sách nhân viên khả dụng khi thay đổi ngày/giờ trong form
  React.useEffect(() => {
    const fetchAvailableStaff = async () => {
      if (!form.NGAY_HEN || !form.GIO_BAT_DAU || !form.GIO_KET_THUC) {
        setAvailableStaff(null);
        return;
      }
      try {
        const API_URL =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
        const params = new URLSearchParams({
          ngayHen: form.NGAY_HEN,
          gioBatDau: form.GIO_BAT_DAU,
          gioKetThuc: form.GIO_KET_THUC,
        });
        if (mode === "edit" && form.ID) {
          params.set("lichHenId", String(form.ID));
        }
        const res = await fetch(
          `${API_URL}/lich-hen/nhan-vien-kha-dung?${params.toString()}`,
        );
        if (res.ok) {
          const data = await res.json();
          setAvailableStaff(Array.isArray(data) ? data : []);
        }
      } catch (e) {
        console.error("Lỗi lấy nhân viên khả dụng:", e);
      }
    };
    if (isModalOpen) {
      fetchAvailableStaff();
    }
  }, [form.NGAY_HEN, form.GIO_BAT_DAU, form.GIO_KET_THUC, form.ID, mode, isModalOpen]);

  function onSearch() {
    setPage(1);
    fetchData(1, q.trim());
  }

  function onRefresh() {
    setQ("");
    setPage(1);
    setErr(null);
    setSuccess(null);
    fetchData(1, "");
    fetchComboboxData();
  }

  function openCreate() {
    setMode("create");
    setForm(emptyForm);
    setErr(null);
    setSuccess(null);
    setIsModalOpen(true);
  }

  function openEdit(x: LichHen) {
    setMode("edit");

    const dichVuHienTai = dsDichVu.find((dv) => dv.ID === x.DICH_VU_ID);
    const loaiDichVuHienTaiId = dichVuHienTai?.LOAI_DICH_VU_ID
      ? String(dichVuHienTai.LOAI_DICH_VU_ID)
      : "";

    setForm({
      ID: x.ID,
      KHACH_HANG_ID: x.KHACH_HANG_ID ? String(x.KHACH_HANG_ID) : "",
      NHAN_VIEN_ID: x.NHAN_VIEN_ID ? String(x.NHAN_VIEN_ID) : "",
      LOAI_DICH_VU_ID: loaiDichVuHienTaiId,
      DICH_VU_ID: x.DICH_VU_ID ? String(x.DICH_VU_ID) : "",
      NGAY_HEN: formatDateInput(x.NGAY_HEN),
      GIO_BAT_DAU: x.GIO_BAT_DAU ?? "",
      GIO_KET_THUC: x.GIO_KET_THUC ?? "",
      TRANG_THAI: (x.TRANG_THAI as TrangThaiUI) ?? "PENDING",
      GHI_CHU: x.GHI_CHU ?? "",
    });
    setErr(null);
    setSuccess(null);
    setIsModalOpen(true);
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSuccess(null);

    if (
      !form.KHACH_HANG_ID.trim() ||
      !form.DICH_VU_ID.trim() ||
      !form.NGAY_HEN ||
      !form.GIO_BAT_DAU ||
      !form.GIO_KET_THUC
    ) {
      setErr(
        "Vui lòng nhập đầy đủ Khách hàng, Dịch vụ, Ngày hẹn, Giờ bắt đầu và Giờ kết thúc.",
      );
      return;
    }

    if (form.GIO_BAT_DAU >= form.GIO_KET_THUC) {
      setErr("Giờ bắt đầu phải nhỏ hơn giờ kết thúc.");
      return;
    }

    const payload = {
      KHACH_HANG_ID: Number(form.KHACH_HANG_ID),
      NHAN_VIEN_ID: form.NHAN_VIEN_ID ? Number(form.NHAN_VIEN_ID) : null,
      DICH_VU_ID: Number(form.DICH_VU_ID),
      NGAY_HEN: form.NGAY_HEN,
      GIO_BAT_DAU: form.GIO_BAT_DAU,
      GIO_KET_THUC: form.GIO_KET_THUC,
      TRANG_THAI: form.TRANG_THAI,
      GHI_CHU: form.GHI_CHU.trim() || "",
    };

    if (mode === "create") {
      setMutating(true);
      try {
        await taoLichHen(payload);
        setPage(1);
        await fetchData(1, q.trim());
        setIsModalOpen(false);
        setForm(emptyForm);
        setSuccess("Thêm lịch hẹn thành công");
      } catch (e: unknown) {
        const error = e as {
          response?: {
            data?: {
              details?: string[] | string;
              message?: string[] | string;
            };
          };
          message?: string;
        };

        const msg =
          error?.response?.data?.details ||
          error?.response?.data?.message ||
          error?.message ||
          "Lỗi thao tác";

        setErr(Array.isArray(msg) ? msg.join(", ") : String(msg));
      } finally {
        setMutating(false);
      }
      return;
    }

    if (mode === "edit") {
      if (!form.ID) {
        setErr("Thiếu ID lịch hẹn.");
        return;
      }
      setConfirmOpen(true);
    }
  }

  async function handleConfirmUpdate(): Promise<void> {
    if (!form.ID) {
      setErr("Thiếu ID lịch hẹn.");
      return;
    }

    setConfirmOpen(false);
    setMutating(true);

    try {
      const payload = {
        KHACH_HANG_ID: Number(form.KHACH_HANG_ID),
        NHAN_VIEN_ID: form.NHAN_VIEN_ID ? Number(form.NHAN_VIEN_ID) : null,
        DICH_VU_ID: Number(form.DICH_VU_ID),
        NGAY_HEN: form.NGAY_HEN,
        GIO_BAT_DAU: form.GIO_BAT_DAU,
        GIO_KET_THUC: form.GIO_KET_THUC,
        TRANG_THAI: form.TRANG_THAI,
        GHI_CHU: form.GHI_CHU.trim() || "",
      };

      await capNhatLichHen(form.ID, payload);
      await fetchData(page, q.trim());

      setIsModalOpen(false);
      setForm(emptyForm);
      setSuccess("Cập nhật lịch hẹn thành công");
    } catch (e: unknown) {
      const error = e as {
        response?: {
          data?: {
            details?: string[] | string;
            message?: string[] | string;
          };
        };
        message?: string;
      };

      const msg =
        error?.response?.data?.details ||
        error?.response?.data?.message ||
        error?.message ||
        "Lỗi thao tác";

      setErr(Array.isArray(msg) ? msg.join(", ") : String(msg));
    } finally {
      setMutating(false);
    }
  }

  function onDelete(x: LichHen) {
    setDeleteTarget(x);
    setDeleteConfirmOpen(true);
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget?.ID) return;

    setDeleteConfirmOpen(false);
    setMutating(true);

    try {
      await xoaLichHen(deleteTarget.ID);

      const newTotalItems = Math.max(0, totalItems - 1);
      const newTotalPages = Math.max(1, Math.ceil(newTotalItems / LIMIT));
      const nextPage = Math.min(page, newTotalPages);

      setDeleteTarget(null);
      setPage(nextPage);
      await fetchData(nextPage, q.trim());
      setSuccess("Xoá lịch hẹn thành công");
    } catch (e: unknown) {
      const error = e as {
        response?: { data?: { message?: string } };
        message?: string;
      };

      setErr(error?.response?.data?.message || error?.message || "Lỗi khi xoá");
    } finally {
      setMutating(false);
    }
  }

  // --- HÀM MAP DỮ LIỆU SANG HÓA ĐƠN ---
  function handleCreateInvoice(x: LichHen) {
    // 50k nếu đã cọc, ngược lại 0
    const tienCoc = x.TRANG_THAI === "DEPOSITED" ? 50000 : 0;
    const giaDichVu = x.DICH_VU?.GIA_DICH_VU ?? 0;

    const params = new URLSearchParams({
      lichHenId: String(x.ID ?? ""),
      tienCoc: String(tienCoc),
      giaDichVu: String(giaDichVu),
    });

    // Chuyển hướng sang trang hóa đơn kèm theo params
    router.push(`/admin/hoa_don?${params.toString()}`);
  }

  return (
    <div className={styles["kh-page"]}>
      <div className={styles["kh-flat"]}>
        <div className={styles["kh-header"]}>
          <h1 className={styles["kh-title"]}>Quản lý lịch hẹn</h1>
        </div>

        <div className={styles["kh-section"]}>
          <h2 className={styles["kh-subtitle"]}>Danh sách lịch hẹn</h2>

          <div className={styles["kh-toolbar"]}>
            <div className={styles["kh-toolbar-left"]}>
              <button
                className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                onClick={openCreate}
                disabled={mutating}
                type="button"
              >
                + Thêm lịch hẹn
              </button>

              <button
                className={`${styles["kh-btn"]} ${styles["kh-btn-icon"]} ${styles["kh-btn-soft"]}`}
                onClick={onRefresh}
                disabled={loading || mutating}
                title="Làm mới"
                type="button"
              >
                <RotateCcw size={18} />
              </button>
            </div>

            <div className={styles["kh-toolbar-right"]}>
              <div
                className={`${styles["kh-search"]} ${styles["kh-search--compact"]}`}
              >
                <input
                  className={styles["kh-input"]}
                  placeholder="Tìm theo khách hàng, nhân viên, dịch vụ..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onSearch();
                    }
                  }}
                />
                <button
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                  type="button"
                  onClick={onSearch}
                >
                  Tìm kiếm
                </button>
              </div>
            </div>
          </div>

          {err && <div className={styles["kh-alert"]}>{err}</div>}
          {success && (
            <div
              className={`${styles["kh-alert"]} ${styles["kh-alert-success"]}`}
              style={{
                backgroundColor: "#e8fff0",
                border: "1px solid #b7ebc6",
                color: "#1f7a3d",
              }}
            >
              {success}
            </div>
          )}

          <div className={styles["kh-table-wrap"]}>
            <div className={styles["kh-table-scroll"]}>
              <table className={styles["kh-table"]}>
                <thead>
                  <tr>
                    <th className={styles["col-stt"]}>STT</th>
                    <th className={styles["col-name"]}>Tên khách hàng</th>
                    <th className={styles["col-staff"]}>Tên nhân viên</th>
                    <th className={styles["col-service"]}>Dịch vụ</th>
                    <th className={styles["col-price"]}>Giá</th>
                    <th className={styles["col-duration"]}>Thời lượng phút</th>
                    <th className={styles["col-date"]}>Ngày hẹn</th>
                    <th className={styles["col-time"]}>Khung giờ</th>
                    <th className={styles["col-status"]}>Trạng thái</th>
                    <th className={styles["col-actions"]}>Thao tác</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={10} className={styles["kh-empty"]}>
                        Đang tải...
                      </td>
                    </tr>
                  ) : ds.length === 0 ? (
                    <tr>
                      <td colSpan={10} className={styles["kh-empty"]}>
                        Không có dữ liệu
                      </td>
                    </tr>
                  ) : (
                    ds.map((x, idx) => {
                      const key = String(x.ID ?? idx);
                      const giaDichVu = x.DICH_VU?.GIA_DICH_VU ?? 0;
                      const thoiLuongPhut = x.DICH_VU?.THOI_LUONG_PHUT ?? 0;

                      // Gọi hàm màu sắc đã chuẩn bị
                      const badgeStyle = getStatusBadgeStyle(x.TRANG_THAI);

                      return (
                        <tr key={key}>
                          <td className={styles["col-stt"]}>
                            {(page - 1) * LIMIT + idx + 1}
                          </td>

                          <td
                            className={`${styles["col-name"]} ${styles["kh-name"]}`}
                          >
                            {x.KHACH_HANG?.HO_TEN ?? "Chưa cập nhật"}
                          </td>

                          <td className={styles["col-staff"]}>
                            {x.NHAN_VIEN?.HO_TEN ?? "Chưa phân công"}
                          </td>

                          <td className={styles["col-service"]}>
                            {x.DICH_VU?.TEN_DICH_VU ?? "Chưa cập nhật"}
                          </td>

                          <td className={styles["col-price"]}>
                            {formatCurrency(giaDichVu)}
                          </td>

                          <td className={styles["col-duration"]}>
                            {thoiLuongPhut ? `${thoiLuongPhut} phút` : "—"}
                          </td>

                          <td className={styles["col-date"]}>
                            {formatDate(x.NGAY_HEN)}
                          </td>

                          <td className={styles["col-time"]}>
                            {x.GIO_BAT_DAU && x.GIO_KET_THUC
                              ? `${x.GIO_BAT_DAU} - ${x.GIO_KET_THUC}`
                              : "Chưa cập nhật"}
                          </td>

                          {/* CỘT TRẠNG THÁI MỚI VỚI MÀU SẮC RIÊNG BIỆT */}
                          <td className={styles["col-status"]}>
                            <span
                              className={styles["kh-badge"]}
                              style={{
                                fontWeight: "600",
                                padding: "6px 12px",
                                borderRadius: "4px",
                                backgroundColor: badgeStyle.bg,
                                color: badgeStyle.text,
                                border: `1px solid ${badgeStyle.border}`,
                                boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {trangThaiToText(x.TRANG_THAI)}
                            </span>
                          </td>

                          <td className={styles["col-actions"]}>
                            <div className={styles["kh-inline-actions"]}>
                              {/* THÊM ICON TẠO HÓA ĐƠN Ở ĐÂY */}
                              <button
                                type="button"
                                className={styles["kh-icon-action"]}
                                style={{ color: "#722ed1" }} // Màu tím đồng bộ với chữ Đã Đặt Cọc
                                title="Tạo hóa đơn"
                                onClick={() => handleCreateInvoice(x)}
                              >
                                <ReceiptText size={18} />
                              </button>

                              <button
                                type="button"
                                className={`${styles["kh-icon-action"]} ${styles["kh-icon-edit"]}`}
                                title="Chỉnh sửa"
                                onClick={() => openEdit(x)}
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                className={`${styles["kh-icon-action"]} ${styles["kh-icon-delete"]}`}
                                title="Xoá"
                                onClick={() => onDelete(x)}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className={styles["kh-pagination"]}>
            <div className={styles["kh-pagination-summary"]}>
              Tổng: {totalItems} lịch hẹn
            </div>

            <div className={styles["kh-pagination-controls"]}>
              <button
                type="button"
                className={styles["kh-page-btn"]}
                disabled={page <= 1 || loading}
                onClick={() => setPage(1)}
                title="Trang đầu"
              >
                «
              </button>

              <button
                type="button"
                className={styles["kh-page-btn"]}
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                title="Trang trước"
              >
                ‹
              </button>

              <button
                type="button"
                className={`${styles["kh-page-btn"]} ${styles["kh-page-btn-active"]}`}
              >
                {page}
              </button>

              <button
                type="button"
                className={styles["kh-page-btn"]}
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                title="Trang sau"
              >
                ›
              </button>

              <button
                type="button"
                className={styles["kh-page-btn"]}
                disabled={page >= totalPages || loading}
                onClick={() => setPage(totalPages)}
                title="Trang cuối"
              >
                »
              </button>
            </div>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className={styles["kh-modal-overlay"]}>
          <div className={styles["kh-modal"]}>
            <div className={styles["kh-modal-header"]}>
              <div className={styles["kh-modal-title"]}>
                {mode === "create" ? "Thêm mới" : "Cập nhật"} lịch hẹn
              </div>

              <button
                className={styles["kh-icon-btn"]}
                onClick={() => setIsModalOpen(false)}
                type="button"
              >
                ✕
              </button>
            </div>

            <form className={styles["kh-form"]} onSubmit={submitForm}>
              <div className={styles["kh-grid"]}>
                <label className={styles["kh-field"]}>
                  <span>Khách hàng *</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.KHACH_HANG_ID}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, KHACH_HANG_ID: e.target.value }))
                    }
                  >
                    <option value="">-- Chọn khách hàng --</option>
                    {dsKhachHang.map((item) => (
                      <option key={item.ID} value={String(item.ID)}>
                        {item.HO_TEN}
                        {item.SO_DIEN_THOAI ? ` - ${item.SO_DIEN_THOAI}` : ""}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={styles["kh-field"]}>
                  <span>Nhân viên</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.NHAN_VIEN_ID}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, NHAN_VIEN_ID: e.target.value }))
                    }
                  >
                    <option value="">-- Chọn nhân viên --</option>
                    {availableStaff
                      ? availableStaff.map((item) => (
                          <option
                            key={item.ID}
                            value={String(item.ID)}
                            disabled={item.DANG_BAN}
                            style={
                              item.DANG_BAN
                                ? { color: "#9ca3af" }
                                : undefined
                            }
                          >
                            {item.HO_TEN ?? "Chưa cập nhật"}
                            {item.DANG_BAN ? " (Đã có lịch)" : ""}
                          </option>
                        ))
                      : dsNhanVien.map((item) => (
                          <option key={item.ID} value={String(item.ID)}>
                            {item.HO_TEN ?? "Chưa cập nhật"}
                          </option>
                        ))}
                  </select>
                </label>

                <label className={styles["kh-field"]}>
                  <span>Loại dịch vụ *</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.LOAI_DICH_VU_ID}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        LOAI_DICH_VU_ID: e.target.value,
                        DICH_VU_ID: "",
                        GIO_KET_THUC: "",
                      }))
                    }
                  >
                    <option value="">-- Chọn loại dịch vụ --</option>
                    {dsLoaiDichVu.map((item) => (
                      <option key={item.ID} value={String(item.ID)}>
                        {item.TEN_LOAI}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={styles["kh-field"]}>
                  <span>Dịch vụ *</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.DICH_VU_ID}
                    disabled={!form.LOAI_DICH_VU_ID}
                    onChange={(e) => {
                      const newDichVuId = e.target.value;
                      const dvSelected = dsDichVu.find(
                        (dv) => String(dv.ID) === newDichVuId,
                      );
                      const thoiLuong = dvSelected?.THOI_LUONG_PHUT || 0;

                      setForm((p) => {
                        let newGioKetThuc = p.GIO_KET_THUC;
                        if (p.GIO_BAT_DAU && thoiLuong > 0) {
                          newGioKetThuc = tinhGioKetThuc(
                            p.GIO_BAT_DAU,
                            thoiLuong,
                          );
                        }
                        return {
                          ...p,
                          DICH_VU_ID: newDichVuId,
                          GIO_KET_THUC: newGioKetThuc,
                        };
                      });
                    }}
                  >
                    <option value="">-- Chọn dịch vụ --</option>
                    {dichVuDaLoc.map((item) => (
                      <option key={item.ID} value={String(item.ID)}>
                        {item.TEN_DICH_VU} -{" "}
                        {Number(item.GIA_DICH_VU ?? 0).toLocaleString("vi-VN")}{" "}
                        VNĐ - {item.THOI_LUONG_PHUT ?? 0} phút
                      </option>
                    ))}
                  </select>
                </label>

                <label className={styles["kh-field"]}>
                  <span>Ngày hẹn *</span>
                  <input
                    type="date"
                    className={styles["kh-input"]}
                    value={form.NGAY_HEN}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, NGAY_HEN: e.target.value }))
                    }
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Giờ bắt đầu *</span>
                  <input
                    type="time"
                    className={styles["kh-input"]}
                    value={form.GIO_BAT_DAU}
                    onChange={(e) => {
                      const newGioBatDau = e.target.value;
                      const dvSelected = dsDichVu.find(
                        (dv) => String(dv.ID) === form.DICH_VU_ID,
                      );
                      const thoiLuong = dvSelected?.THOI_LUONG_PHUT || 0;

                      setForm((p) => {
                        let newGioKetThuc = p.GIO_KET_THUC;
                        if (newGioBatDau && thoiLuong > 0) {
                          newGioKetThuc = tinhGioKetThuc(
                            newGioBatDau,
                            thoiLuong,
                          );
                        }
                        return {
                          ...p,
                          GIO_BAT_DAU: newGioBatDau,
                          GIO_KET_THUC: newGioKetThuc,
                        };
                      });
                    }}
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Giờ kết thúc (Tự động) *</span>
                  <input
                    type="time"
                    className={styles["kh-input"]}
                    value={form.GIO_KET_THUC}
                    readOnly
                    style={{
                      backgroundColor: "#f3f4f6",
                      cursor: "not-allowed",
                      color: "#6b7280",
                    }}
                  />
                </label>

                {/* CẬP NHẬT DANH SÁCH SELECT TRẠNG THÁI */}
                <label className={styles["kh-field"]}>
                  <span>Trạng thái</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.TRANG_THAI}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        TRANG_THAI: e.target.value as TrangThaiUI,
                      }))
                    }
                  >
                    <option value="PENDING">Chưa xác nhận</option>
                    <option value="DEPOSITED">Đã đặt cọc</option>
                    <option value="CONFIRMED">Đã xác nhận</option>
                    <option value="COMPLETED">Đã hoàn thành</option>
                    <option value="CANCELLED">Đã hủy</option>
                  </select>
                </label>

                <label
                  className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}
                >
                  <span>Ghi chú</span>
                  <textarea
                    className={styles["kh-textarea"]}
                    rows={3}
                    value={form.GHI_CHU}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, GHI_CHU: e.target.value }))
                    }
                    placeholder="Nhập ghi chú..."
                  />
                </label>
              </div>

              <div className={styles["kh-modal-actions"]}>
                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-soft"]}`}
                  onClick={() => setIsModalOpen(false)}
                >
                  Huỷ
                </button>

                <button
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                  type="submit"
                  disabled={mutating}
                >
                  {mutating
                    ? "Đang lưu..."
                    : mode === "create"
                      ? "Thêm mới"
                      : "Cập nhật"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmOpen && (
        <div className={styles["kh-modal-overlay"]}>
          <div
            className={`${styles["kh-modal"]} ${styles["kh-confirm-modal"]}`}
          >
            <div className={styles["kh-modal-header"]}>
              <div className={styles["kh-modal-title"]}>Xác nhận cập nhật</div>

              <button
                className={styles["kh-icon-btn"]}
                onClick={() => setConfirmOpen(false)}
                type="button"
              >
                ✕
              </button>
            </div>

            <div
              className={`${styles["kh-form"]} ${styles["kh-confirm-body"]}`}
            >
              <p className={styles["kh-confirm-text"]}>
                Bạn có chắc chắn muốn cập nhật lịch hẹn này không?
              </p>

              <div className={styles["kh-modal-actions"]}>
                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-soft"]}`}
                  onClick={() => setConfirmOpen(false)}
                  disabled={mutating}
                >
                  Huỷ
                </button>

                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                  onClick={handleConfirmUpdate}
                  disabled={mutating}
                >
                  {mutating ? "Đang cập nhật..." : "Xác nhận"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteConfirmOpen && (
        <div className={styles["kh-modal-overlay"]}>
          <div
            className={`${styles["kh-modal"]} ${styles["kh-confirm-modal"]}`}
          >
            <div className={styles["kh-modal-header"]}>
              <div className={styles["kh-modal-title"]}>Xác nhận xoá</div>

              <button
                className={styles["kh-icon-btn"]}
                onClick={() => {
                  setDeleteConfirmOpen(false);
                  setDeleteTarget(null);
                }}
                type="button"
              >
                ✕
              </button>
            </div>

            <div
              className={`${styles["kh-form"]} ${styles["kh-confirm-body"]}`}
            >
              <p className={styles["kh-confirm-text"]}>
                Bạn có chắc chắn muốn xoá lịch hẹn này không?
              </p>

              <div className={styles["kh-modal-actions"]}>
                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-soft"]}`}
                  onClick={() => {
                    setDeleteConfirmOpen(false);
                    setDeleteTarget(null);
                  }}
                  disabled={mutating}
                >
                  Huỷ
                </button>

                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                  onClick={handleConfirmDelete}
                  disabled={mutating}
                >
                  {mutating ? "Đang xoá..." : "Xác nhận xoá"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
