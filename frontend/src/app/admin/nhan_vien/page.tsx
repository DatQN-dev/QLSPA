"use client";

import * as React from "react";
import styles from "./nhan-vien.module.css";
import { RotateCcw, Pencil, Trash2 } from "lucide-react";

import { NhanVien } from "src/app/types/nhanVien";
import {
  layDanhSachNhanVien,
  taoNhanVien,
  capNhatNhanVien,
  xoaNhanVien,
} from "src/app/services/nhanVien.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

type GioiTinhUI = "" | "nam" | "nu";

type FormState = {
  ID?: number;
  HO_TEN: string;
  SO_DIEN_THOAI: string;
  EMAIL: string;
  GIOI_TINH: GioiTinhUI;
  DANG_HOAT_DONG: boolean;
  VAI_TRO: string;
};

const emptyForm: FormState = {
  HO_TEN: "",
  SO_DIEN_THOAI: "",
  EMAIL: "",
  GIOI_TINH: "",
  DANG_HOAT_DONG: true,
  VAI_TRO: "staff",
};

function gioiTinhToBool(v: GioiTinhUI): boolean | undefined {
  if (v === "nam") return true;
  if (v === "nu") return false;
  return undefined;
}

function boolToGioiTinhUI(v: unknown): GioiTinhUI {
  if (v === true) return "nam";
  if (v === false) return "nu";
  return "";
}

function gioiTinhToText(v: unknown) {
  const gt = boolToGioiTinhUI(v);
  if (gt === "nam") return "Nam";
  if (gt === "nu") return "Nữ";
  return "Chưa cập nhật";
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

function getImageSrc(path?: string | null) {
  if (!path) return "";
  const trimmed = String(path).trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("blob:")) return trimmed;

  // CHÍNH LÀ DÒNG NÀY: Nếu phát hiện ảnh Base64 thì trả về luôn, KHÔNG ĐƯỢC GHÉP URL
  if (trimmed.startsWith("data:")) return trimmed;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    return `${API_BASE_URL}${trimmed}`;
  }
  return `${API_BASE_URL}/${trimmed}`;
}

function parseJwt(token: string) {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split("")
        .map(function (c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join(""),
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

export default function PageNhanVien() {
  const LIMIT = 5;

  const [currentUserRole, setCurrentUserRole] = React.useState<string | null>(
    null,
  );

  const [ds, setDs] = React.useState<NhanVien[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [mutating, setMutating] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  const [q, setQ] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [totalItems, setTotalItems] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);

  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [mode, setMode] = React.useState<"create" | "edit">("create");
  const [form, setForm] = React.useState<FormState>(emptyForm);

  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState("");

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<NhanVien | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);

  React.useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const userObj = JSON.parse(userStr);
        if (userObj && userObj.VAI_TRO) {
          setCurrentUserRole(userObj.VAI_TRO);
        } else if (userObj && userObj.role) {
          setCurrentUserRole(userObj.role);
        }
      } catch (e) {
        console.error("Lỗi đọc thông tin phân quyền:", e);
      }
    }
  }, []);

  const fetchData = React.useCallback(
    async (pageToLoad = page, keyword = q.trim()) => {
      setLoading(true);
      setErr(null);

      try {
        const response = await layDanhSachNhanVien(pageToLoad, LIMIT, keyword);
        const items = extractArray<NhanVien>(response);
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
        console.error("Lỗi tải dữ liệu nhân viên:", e);
        setErr("Lỗi tải dữ liệu. Vui lòng kiểm tra quyền truy cập.");
        setDs([]);
        setTotalItems(0);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    },
    [page, q],
  );

  React.useEffect(() => {
    fetchData(page);
  }, [page, fetchData]);

  React.useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(null), 3000);
    return () => clearTimeout(timer);
  }, [success]);

  React.useEffect(() => {
    return () => {
      if (previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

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
  }

  function resetFileState() {
    if (previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl("");
  }

  function resetFormAndClose() {
    setForm(emptyForm);
    resetFileState();
    setIsModalOpen(false);
  }

  function openCreate() {
    setMode("create");
    setForm(emptyForm);
    setErr(null);
    setSuccess(null);
    resetFileState();
    setIsModalOpen(true);
  }

  function openEdit(x: NhanVien) {
    setMode("edit");
    setForm({
      ID: x.ID,
      HO_TEN: x.HO_TEN ?? "",
      SO_DIEN_THOAI: x.SO_DIEN_THOAI ?? "",
      EMAIL: x.EMAIL ?? "",
      GIOI_TINH: boolToGioiTinhUI(x.GIOI_TINH),
      DANG_HOAT_DONG: !!x.DANG_HOAT_DONG,
      VAI_TRO: (x as any).VAI_TRO ?? "staff",
    });
    setErr(null);
    setSuccess(null);
    resetFileState();
    setPreviewUrl(getImageSrc((x as any).HINH_ANH));
    setIsModalOpen(true);
  }

  function onChooseFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErr("Vui lòng chọn file hình ảnh.");
      return;
    }

    if (previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }

    setErr(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSuccess(null);

    if (!form.HO_TEN.trim()) {
      setErr("Vui lòng nhập họ tên.");
      return;
    }

    if (
      form.EMAIL.trim() &&
      !form.EMAIL.trim().toLowerCase().endsWith("@gmail.com")
    ) {
      setErr("Email phải có định dạng @gmail.com (ví dụ: abc@gmail.com)");
      return;
    }

    if (form.SO_DIEN_THOAI.trim() && form.SO_DIEN_THOAI.trim().length !== 10) {
      setErr("Số điện thoại phải bao gồm đúng 10 chữ số.");
      return;
    }

    if (mode === "create") {
      setMutating(true);

      try {
        const payload = new FormData();
        payload.append("HO_TEN", form.HO_TEN.trim());
        payload.append("SO_DIEN_THOAI", form.SO_DIEN_THOAI.trim());
        payload.append("EMAIL", form.EMAIL.trim());
        payload.append("DANG_HOAT_DONG", String(form.DANG_HOAT_DONG));
        payload.append("VAI_TRO", form.VAI_TRO);

        const gioiTinh = gioiTinhToBool(form.GIOI_TINH);
        if (gioiTinh === true || gioiTinh === false) {
          payload.append("GIOI_TINH", String(gioiTinh));
        }

        if (selectedFile) {
          payload.append("HINH_ANH", selectedFile);
        }

        await taoNhanVien(payload);
        setPage(1);
        await fetchData(1, q.trim());
        resetFormAndClose();
        setSuccess("Thêm nhân viên thành công");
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
        setErr("Thiếu ID nhân viên.");
        return;
      }

      setConfirmOpen(true);
    }
  }

  async function handleConfirmUpdate(): Promise<void> {
    if (!form.ID) {
      setErr("Thiếu ID nhân viên.");
      return;
    }

    setConfirmOpen(false);
    setMutating(true);

    try {
      const payload = new FormData();
      payload.append("HO_TEN", form.HO_TEN.trim());
      payload.append("SO_DIEN_THOAI", form.SO_DIEN_THOAI.trim());
      payload.append("EMAIL", form.EMAIL.trim());
      payload.append("DANG_HOAT_DONG", String(form.DANG_HOAT_DONG));
      payload.append("VAI_TRO", form.VAI_TRO);

      const gioiTinh = gioiTinhToBool(form.GIOI_TINH);
      if (gioiTinh === true || gioiTinh === false) {
        payload.append("GIOI_TINH", String(gioiTinh));
      }

      if (selectedFile) {
        payload.append("HINH_ANH", selectedFile);
      }

      await capNhatNhanVien(form.ID, payload);
      await fetchData(page, q.trim());

      resetFormAndClose();
      setSuccess("Cập nhật nhân viên thành công");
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

  function onDelete(x: NhanVien) {
    setDeleteTarget(x);
    setDeleteConfirmOpen(true);
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget?.ID) return;

    setDeleteConfirmOpen(false);
    setMutating(true);

    try {
      await xoaNhanVien(deleteTarget.ID);

      const newTotalItems = Math.max(0, totalItems - 1);
      const newTotalPages = Math.max(1, Math.ceil(newTotalItems / LIMIT));
      const nextPage = Math.min(page, newTotalPages);

      setDeleteTarget(null);
      setPage(nextPage);
      await fetchData(nextPage, q.trim());
      setSuccess("Xoá nhân viên thành công");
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

  // CHỈ SUPER ADMIN MỚI ĐƯỢC PHÉP THAO TÁC (Thêm/Sửa/Xóa)
  const isSuperAdmin = currentUserRole === "super_admin";

  return (
    <div className={styles["kh-page"]}>
      <div className={styles["kh-flat"]}>
        <div className={styles["kh-header"]}>
          <h1 className={styles["kh-title"]}>Quản lý nhân viên</h1>
        </div>

        <div className={styles["kh-section"]}>
          <h2 className={styles["kh-subtitle"]}>Danh sách nhân viên</h2>

          <div className={styles["kh-toolbar"]}>
            <div className={styles["kh-toolbar-left"]}>
              {/* CHỈ HIỂN THỊ NÚT THÊM NẾU LÀ SUPER ADMIN */}
              {isSuperAdmin && (
                <button
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                  onClick={openCreate}
                  disabled={mutating}
                  type="button"
                >
                  + Thêm nhân viên
                </button>
              )}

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
                  placeholder="Tìm theo tên, SĐT hoặc email..."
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
              className={styles["kh-alert"]}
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
                    <th className={styles["col-ten"]}>Họ và tên</th>
                    <th className={styles["col-hinh-anh"]}>Hình ảnh</th>
                    <th className={styles["col-sdt"]}>Số điện thoại</th>
                    <th className={styles["col-email"]}>Email</th>
                    <th className={styles["col-gioi-tinh"]}>Giới tính</th>
                    <th>Vai trò</th>
                    <th className={styles["col-trang-thai"]}>Trạng thái</th>
                    {/* CHỈ HIỂN THỊ CỘT THAO TÁC NẾU LÀ SUPER ADMIN */}
                    {isSuperAdmin && (
                      <th className={styles["col-actions"]}>Thao tác</th>
                    )}
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td
                        colSpan={isSuperAdmin ? 9 : 8}
                        className={styles["kh-empty"]}
                      >
                        Đang tải...
                      </td>
                    </tr>
                  ) : ds.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isSuperAdmin ? 9 : 8}
                        className={styles["kh-empty"]}
                      >
                        Không có dữ liệu
                      </td>
                    </tr>
                  ) : (
                    ds.map((x, idx) => {
                      const key = String(x.ID ?? x.MA_NHAN_VIEN ?? idx);
                      const imageSrc = getImageSrc((x as any).HINH_ANH);
                      const vaiTro = (x as any).VAI_TRO;

                      return (
                        <tr key={key}>
                          <td className={styles["col-stt"]}>
                            {(page - 1) * LIMIT + idx + 1}
                          </td>

                          <td className={styles["col-ten"]}>
                            <span className={styles["kh-strong"]}>
                              {x.HO_TEN ?? ""}
                            </span>
                          </td>

                          <td className={styles["col-hinh-anh"]}>
                            {imageSrc ? (
                              <img
                                src={imageSrc}
                                alt={x.HO_TEN ?? "Ảnh nhân viên"}
                                className={styles["sp-thumb"]}
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <span className={styles["kh-muted"]}>
                                Chưa cập nhật
                              </span>
                            )}
                          </td>

                          <td className={styles["col-sdt"]}>
                            {x.SO_DIEN_THOAI ?? "—"}
                          </td>

                          <td className={styles["col-email"]}>
                            {x.EMAIL ?? "—"}
                          </td>

                          <td className={styles["col-gioi-tinh"]}>
                            {gioiTinhToText(x.GIOI_TINH)}
                          </td>

                          <td>
                            <span
                              style={{
                                fontWeight: 600,
                                color:
                                  vaiTro === "super_admin"
                                    ? "#d97706"
                                    : vaiTro === "admin"
                                      ? "#2563eb"
                                      : "#475569",
                              }}
                            >
                              {vaiTro === "super_admin"
                                ? "Chủ Spa"
                                : vaiTro === "admin"
                                  ? "Quản lý"
                                  : "Nhân viên"}
                            </span>
                          </td>

                          <td className={styles["col-trang-thai"]}>
                            <span
                              className={`${styles["kh-badge"]} ${
                                x.DANG_HOAT_DONG
                                  ? styles["kh-badge--active"]
                                  : styles["kh-badge--inactive"]
                              }`}
                              style={{
                                fontWeight: "600",
                                padding: "6px 12px",
                                border: x.DANG_HOAT_DONG
                                  ? "1px solid #10b981"
                                  : "1px solid #ef4444",
                                color: x.DANG_HOAT_DONG ? "#047857" : "#b91c1c",
                                backgroundColor: x.DANG_HOAT_DONG
                                  ? "#d1fae5"
                                  : "#fee2e2",
                                boxShadow: "0 2px 4px rgba(0,0,0,0.08)",
                              }}
                            >
                              {x.DANG_HOAT_DONG ? "Đang làm việc" : "Đã nghỉ"}
                            </span>
                          </td>

                          {/* CHỈ HIỂN THỊ NÚT SỬA/XÓA NẾU LÀ SUPER ADMIN */}
                          {isSuperAdmin && (
                            <td className={styles["col-actions"]}>
                              <div className={styles["kh-inline-actions"]}>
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
                          )}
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
              Tổng: {totalItems} nhân viên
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
                {mode === "create" ? "Thêm mới" : "Cập nhật"} nhân viên
              </div>

              <button
                className={styles["kh-icon-btn"]}
                onClick={resetFormAndClose}
                type="button"
              >
                ✕
              </button>
            </div>

            <form className={styles["kh-form"]} onSubmit={submitForm}>
              <div className={styles["kh-grid"]}>
                <label className={styles["kh-field"]}>
                  <span>Họ và tên *</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.HO_TEN}
                    placeholder="Nguyễn Văn A"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        HO_TEN: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Giới tính</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.GIOI_TINH}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        GIOI_TINH: e.target.value as GioiTinhUI,
                      }))
                    }
                  >
                    <option value="">-- Chọn giới tính --</option>
                    <option value="nam">Nam</option>
                    <option value="nu">Nữ</option>
                  </select>
                </label>

                <label className={styles["kh-field"]}>
                  <span>Số điện thoại (10 số)</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.SO_DIEN_THOAI}
                    onChange={(e) => {
                      const onlyNums = e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 10);
                      setForm((p) => ({
                        ...p,
                        SO_DIEN_THOAI: onlyNums,
                      }));
                    }}
                    placeholder="0901234567"
                    maxLength={10}
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Email (@gmail.com)</span>
                  <input
                    className={styles["kh-input"]}
                    type="email"
                    value={form.EMAIL}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        EMAIL: e.target.value,
                      }))
                    }
                    placeholder="vi-du@gmail.com"
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Trạng thái</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.DANG_HOAT_DONG ? "true" : "false"}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        DANG_HOAT_DONG: e.target.value === "true",
                      }))
                    }
                  >
                    <option value="true">Đang làm việc</option>
                    <option value="false">Đã nghỉ</option>
                  </select>
                </label>

                <label className={styles["kh-field"]}>
                  <span>Phân quyền vai trò</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.VAI_TRO}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, VAI_TRO: e.target.value }))
                    }
                  >
                    <option value="staff">Nhân viên (Thợ)</option>
                    {isSuperAdmin && (
                      <option value="admin">Quản lý (Admin)</option>
                    )}
                  </select>
                </label>

                <div
                  className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}
                >
                  <span
                    style={{
                      display: "block",
                      textAlign: "center",
                      marginBottom: "8px",
                    }}
                  >
                    Hình ảnh
                  </span>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                    }}
                  >
                    <label
                      style={{
                        width: "150px",
                        height: "150px",
                        border: "2px dashed #cbd5e1",
                        borderRadius: "8px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        overflow: "hidden",
                        backgroundColor: "#f8fafc",
                        position: "relative",
                      }}
                      title="Nhấn để chọn ảnh"
                    >
                      <input
                        type="file"
                        accept="image/*"
                        onChange={onChooseFile}
                        style={{ display: "none" }}
                      />
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt="Preview"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <span
                          style={{
                            color: "#64748b",
                            fontSize: "14px",
                            fontWeight: "500",
                          }}
                        >
                          + Chọn ảnh
                        </span>
                      )}
                    </label>

                    {selectedFile && (
                      <div
                        style={{
                          marginTop: "8px",
                          fontSize: "13px",
                          color: "#64748b",
                        }}
                      >
                        {selectedFile.name}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles["kh-modal-actions"]}>
                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-soft"]}`}
                  onClick={resetFormAndClose}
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
                Bạn có chắc chắn muốn cập nhật nhân viên này không?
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
                Bạn có chắc chắn muốn xoá nhân viên này không?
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
