"use client";

import * as React from "react";
import styles from "./san-pham.module.css";
import { RotateCcw, Pencil, Trash2 } from "lucide-react";

import { SanPham } from "src/app/types/sanPham";
import {
  capNhatSanPham,
  layDanhSachSanPham,
  taoSanPham,
  xoaSanPham,
} from "src/app/services/sanPham.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

type FormState = {
  ID?: number;
  TEN_SAN_PHAM: string;
  GIA_BAN: string;
  SO_LUONG_TON: string;
  HAN_SU_DUNG: string;
  DANG_HOAT_DONG: boolean;
};

const emptyForm: FormState = {
  TEN_SAN_PHAM: "",
  GIA_BAN: "",
  SO_LUONG_TON: "0",
  HAN_SU_DUNG: "",
  DANG_HOAT_DONG: true,
};

function formatCurrency(value: unknown) {
  if (value === undefined || value === null || value === "") return "0 VNĐ";
  const num = Number(value);
  if (Number.isNaN(num)) return "0 VNĐ";
  return `${num.toLocaleString("vi-VN")} VNĐ`;
}

function toDateInputValue(value?: string | Date | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

function formatDate(value?: string | Date | null) {
  if (!value) return "Chưa cập nhật";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Chưa cập nhật";
  return d.toLocaleDateString("vi-VN");
}

function getImageSrc(path?: string | null) {
  if (!path) return "";
  const trimmed = String(path).trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("blob:")) return trimmed;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (trimmed.startsWith("/")) {
    return `${API_BASE_URL}${trimmed}`;
  }
  return `${API_BASE_URL}/${trimmed}`;
}

function extractArray<T = unknown>(response: unknown): T[] {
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

export default function PageSanPham() {
  const LIMIT = 5;

  const [ds, setDs] = React.useState<SanPham[]>([]);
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
  const [deleteTarget, setDeleteTarget] = React.useState<SanPham | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);

  const fetchData = React.useCallback(
    async (pageToLoad = page, keyword = q.trim()) => {
      setLoading(true);
      setErr(null);

      try {
        const response = await layDanhSachSanPham(pageToLoad, LIMIT, keyword);
        const items = extractArray<SanPham>(response);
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
        console.error("Lỗi tải dữ liệu sản phẩm:", e);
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
    fetchData(1, "");
    setErr(null);
    setSuccess(null);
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

  function openEdit(x: SanPham) {
    setMode("edit");
    setForm({
      ID: x.ID,
      TEN_SAN_PHAM: x.TEN_SAN_PHAM ?? "",
      GIA_BAN:
        x.GIA_BAN !== undefined && x.GIA_BAN !== null ? String(x.GIA_BAN) : "",
      SO_LUONG_TON:
        x.SO_LUONG_TON !== undefined && x.SO_LUONG_TON !== null
          ? String(x.SO_LUONG_TON)
          : "0",
      HAN_SU_DUNG: toDateInputValue(x.HAN_SU_DUNG),
      DANG_HOAT_DONG: !!x.DANG_HOAT_DONG,
    });
    setErr(null);
    setSuccess(null);
    resetFileState();
    setPreviewUrl(getImageSrc(x.HINH_ANH));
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

    if (!form.TEN_SAN_PHAM.trim()) {
      setErr("Vui lòng nhập tên sản phẩm.");
      return;
    }

    if (form.GIA_BAN.trim()) {
      const gia = Number(form.GIA_BAN);
      if (Number.isNaN(gia) || gia < 0) {
        setErr("Giá bán phải là số lớn hơn hoặc bằng 0.");
        return;
      }
    }

    if (form.SO_LUONG_TON.trim()) {
      const soLuong = Number(form.SO_LUONG_TON);
      if (Number.isNaN(soLuong) || soLuong < 0 || !Number.isInteger(soLuong)) {
        setErr("Số lượng tồn phải là số nguyên lớn hơn hoặc bằng 0.");
        return;
      }
    }

    if (mode === "create") {
      setMutating(true);
      try {
        const payload = new FormData();
        payload.append("TEN_SAN_PHAM", form.TEN_SAN_PHAM.trim());
        payload.append(
          "GIA_BAN",
          form.GIA_BAN.trim() ? String(Number(form.GIA_BAN)) : "0",
        );
        payload.append(
          "SO_LUONG_TON",
          form.SO_LUONG_TON.trim() ? String(Number(form.SO_LUONG_TON)) : "0",
        );
        payload.append("DANG_HOAT_DONG", String(form.DANG_HOAT_DONG));

        if (form.HAN_SU_DUNG) {
          payload.append("HAN_SU_DUNG", form.HAN_SU_DUNG);
        }

        if (selectedFile) {
          payload.append("HINH_ANH", selectedFile);
        }

        await taoSanPham(payload);
        setPage(1);
        await fetchData(1, q.trim());
        resetFormAndClose();
        setSuccess("Thêm sản phẩm thành công");
      } catch (e: any) {
        console.error("Lỗi thêm sản phẩm:", e?.response?.data || e);
        const msg =
          e?.response?.data?.message ||
          e?.response?.data?.details ||
          e?.message ||
          "Lỗi thao tác";
        setErr(Array.isArray(msg) ? msg.join(", ") : String(msg));
      } finally {
        setMutating(false);
      }
      return;
    }

    if (mode === "edit") {
      if (!form.ID) {
        setErr("Thiếu ID sản phẩm.");
        return;
      }
      setConfirmOpen(true);
    }
  }

  async function handleConfirmUpdate() {
    if (!form.ID) {
      setErr("Thiếu ID sản phẩm.");
      return;
    }

    setConfirmOpen(false);
    setMutating(true);

    try {
      const payload = new FormData();
      payload.append("TEN_SAN_PHAM", form.TEN_SAN_PHAM.trim());
      payload.append(
        "GIA_BAN",
        form.GIA_BAN.trim() ? String(Number(form.GIA_BAN)) : "0",
      );
      payload.append(
        "SO_LUONG_TON",
        form.SO_LUONG_TON.trim() ? String(Number(form.SO_LUONG_TON)) : "0",
      );
      payload.append("DANG_HOAT_DONG", String(form.DANG_HOAT_DONG));

      if (form.HAN_SU_DUNG) {
        payload.append("HAN_SU_DUNG", form.HAN_SU_DUNG);
      }

      if (selectedFile) {
        payload.append("HINH_ANH", selectedFile);
      }

      await capNhatSanPham(form.ID, payload);
      await fetchData(page, q.trim());

      resetFormAndClose();
      setSuccess("Cập nhật sản phẩm thành công");
    } catch (e: any) {
      console.error("Lỗi cập nhật sản phẩm:", e?.response?.data || e);
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.details ||
        e?.message ||
        "Lỗi thao tác";
      setErr(Array.isArray(msg) ? msg.join(", ") : String(msg));
    } finally {
      setMutating(false);
    }
  }

  function onDelete(x: SanPham) {
    setDeleteTarget(x);
    setDeleteConfirmOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget?.ID) return;

    setDeleteConfirmOpen(false);
    setMutating(true);

    try {
      await xoaSanPham(deleteTarget.ID);

      const newTotalItems = Math.max(0, totalItems - 1);
      const newTotalPages = Math.max(1, Math.ceil(newTotalItems / LIMIT));
      const nextPage = Math.min(page, newTotalPages);

      setDeleteTarget(null);
      setPage(nextPage);
      await fetchData(nextPage, q.trim());
      setSuccess("Xoá sản phẩm thành công");
    } catch (e: any) {
      console.error("Lỗi xoá sản phẩm:", e);
      setErr(e?.response?.data?.message || e?.message || "Lỗi khi xoá");
    } finally {
      setMutating(false);
    }
  }

  return (
    <div className={styles["kh-page"]}>
      <div className={styles["kh-flat"]}>
        <div className={styles["kh-header"]}>
          <h1 className={styles["kh-title"]}>Quản lý sản phẩm</h1>
        </div>

        <div className={styles["kh-section"]}>
          <h2 className={styles["kh-subtitle"]}>Danh sách sản phẩm</h2>

          <div className={styles["kh-toolbar"]}>
            <div className={styles["kh-toolbar-left"]}>
              <button
                className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                onClick={openCreate}
                disabled={mutating}
                type="button"
              >
                + Thêm sản phẩm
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
                  placeholder="Tìm theo tên sản phẩm..."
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
                    <th className={styles["col-ten"]}>Tên sản phẩm</th>
                    <th className={styles["col-hinh-anh"]}>Hình ảnh</th>
                    <th className={styles["col-gia"]}>Giá bán</th>
                    <th className={styles["col-so-luong-ton"]}>Số lượng tồn</th>
                    <th className={styles["col-han-su-dung"]}>Hạn sử dụng</th>
                    <th className={styles["col-trang-thai"]}>Trạng thái</th>
                    <th className={styles["col-actions"]}>Thao tác</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className={styles["kh-empty"]}>
                        Đang tải...
                      </td>
                    </tr>
                  ) : ds.length === 0 ? (
                    <tr>
                      <td colSpan={8} className={styles["kh-empty"]}>
                        Không có dữ liệu
                      </td>
                    </tr>
                  ) : (
                    ds.map((x, idx) => {
                      const key = String(x.ID ?? x.MA_SAN_PHAM ?? idx);
                      const imageSrc = getImageSrc(x.HINH_ANH);
                      const isLowStock = Number(x.SO_LUONG_TON) <= 10;

                      return (
                        <tr key={key}>
                          <td className={styles["col-stt"]}>
                            {(page - 1) * LIMIT + idx + 1}
                          </td>

                          <td className={styles["col-ten"]}>
                            <span className={styles["kh-strong"]}>
                              {x.TEN_SAN_PHAM ?? ""}
                            </span>
                          </td>

                          <td className={styles["col-hinh-anh"]}>
                            {imageSrc ? (
                              <img
                                src={imageSrc}
                                alt={x.TEN_SAN_PHAM ?? "Ảnh sản phẩm"}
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

                          <td className={styles["col-gia"]}>
                            {formatCurrency(x.GIA_BAN)}
                          </td>

                          <td className={styles["col-so-luong-ton"]}>
                            <span
                              style={{ display: "block", fontSize: "15px" }}
                            >
                              {x.SO_LUONG_TON ?? 0}
                            </span>
                            {/* Hiển thị cảnh báo sắp hết hàng nếu <= 5 */}
                            {isLowStock && (
                              <span
                                style={{
                                  display: "inline-block",
                                  fontSize: "12px",
                                  color: "#ef4444",
                                  backgroundColor: "#fee2e2",
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                  fontWeight: "500",
                                  marginTop: "4px",
                                }}
                              >
                                Sắp hết hàng
                              </span>
                            )}
                          </td>

                          <td className={styles["col-han-su-dung"]}>
                            {formatDate(x.HAN_SU_DUNG)}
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
                              {x.DANG_HOAT_DONG ? "Hoạt động" : "Ngưng"}
                            </span>
                          </td>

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
              Tổng: {totalItems} sản phẩm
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
                {mode === "create" ? "Thêm mới" : "Cập nhật"} sản phẩm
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
                  <span>Tên sản phẩm *</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.TEN_SAN_PHAM}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        TEN_SAN_PHAM: e.target.value,
                      }))
                    }
                    placeholder="Ví dụ: Sữa tươi"
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Giá bán</span>
                  <input
                    className={styles["kh-input"]}
                    type="number"
                    min={0}
                    value={form.GIA_BAN}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, GIA_BAN: e.target.value }))
                    }
                    placeholder="0"
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Số lượng tồn</span>
                  <input
                    className={styles["kh-input"]}
                    type="number"
                    min={0}
                    step={1}
                    value={form.SO_LUONG_TON}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        SO_LUONG_TON: e.target.value,
                      }))
                    }
                    placeholder="0"
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Hạn sử dụng</span>
                  <input
                    type="date"
                    className={styles["kh-input"]}
                    value={form.HAN_SU_DUNG}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        HAN_SU_DUNG: e.target.value,
                      }))
                    }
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
                    <option value="true">Hoạt động</option>
                    <option value="false">Ngưng</option>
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
                        style={{ display: "none" }} // Ẩn input gốc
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
                Bạn có chắc chắn muốn cập nhật sản phẩm này không?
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
                Bạn có chắc chắn muốn xoá sản phẩm này không?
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
