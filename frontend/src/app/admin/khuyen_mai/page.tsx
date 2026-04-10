"use client";

import * as React from "react";
import styles from "./khuyen-mai.module.css";
import { RotateCcw, Pencil, Trash2 } from "lucide-react";

import { KhuyenMai } from "src/app/types/khuyenMai";
import {
  capNhatKhuyenMai,
  layDanhSachKhuyenMai,
  taoKhuyenMai,
  xoaKhuyenMai,
} from "src/app/services/khuyenMai.service";

type LoaiGiamGiaUI = "PHAN_TRAM";

type FormState = {
  ID?: number;
  TEN_KHUYEN_MAI: string;
  LOAI_GIAM_GIA: LoaiGiamGiaUI;
  GIA_TRI_GIAM: string;

  // --- BỔ SUNG 2 TRƯỜNG MỚI ---
  LOAI_DOI_TUONG: "ALL" | "LOYAL";
  SO_LAN_TOI_THIEU: string;
  // ---------------------------

  NGAY_BAT_DAU: string;
  NGAY_KET_THUC: string;
  TRANG_THAI: boolean;
  MO_TA: string;
};

const emptyForm: FormState = {
  TEN_KHUYEN_MAI: "",
  LOAI_GIAM_GIA: "PHAN_TRAM",
  GIA_TRI_GIAM: "",
  LOAI_DOI_TUONG: "ALL", // Mặc định là cho tất cả
  SO_LAN_TOI_THIEU: "0",
  NGAY_BAT_DAU: "",
  NGAY_KET_THUC: "",
  TRANG_THAI: true,
  MO_TA: "",
};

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

function formatDateInput(value?: string | Date | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

function formatDateDisplay(value?: string | Date | null) {
  if (!value) return "Chưa cập nhật";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Chưa cập nhật";
  return d.toLocaleDateString("vi-VN");
}

function formatPercent(value?: number | string | null) {
  if (value === null || value === undefined || value === "") return "0%";
  return `${Number(value)}%`;
}

function loaiGiamGiaToText(value?: string | null) {
  if (value === "PHAN_TRAM") return "Phần trăm";
  return "Phần trăm";
}

export default function PageKhuyenMai() {
  const LIMIT = 5;

  const [ds, setDs] = React.useState<KhuyenMai[]>([]);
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

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<KhuyenMai | null>(
    null,
  );
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);

  const fetchData = React.useCallback(
    async (pageToLoad = page, keyword = q.trim()) => {
      setLoading(true);
      setErr(null);

      try {
        const response = await layDanhSachKhuyenMai(pageToLoad, LIMIT, keyword);
        const items = extractArray<KhuyenMai>(response);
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
        console.error("Lỗi tải dữ liệu khuyến mãi:", e);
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

  function openCreate() {
    setMode("create");
    setForm(emptyForm);
    setErr(null);
    setSuccess(null);
    setIsModalOpen(true);
  }

  function openEdit(x: KhuyenMai) {
    setMode("edit");
    setForm({
      ID: x.ID,
      TEN_KHUYEN_MAI: x.TEN_KHUYEN_MAI ?? "",
      LOAI_GIAM_GIA: (x.LOAI_GIAM_GIA as LoaiGiamGiaUI) ?? "PHAN_TRAM",
      GIA_TRI_GIAM:
        x.GIA_TRI_GIAM !== undefined && x.GIA_TRI_GIAM !== null
          ? String(x.GIA_TRI_GIAM)
          : "",

      // Load dữ liệu đối tượng
      LOAI_DOI_TUONG: (x.LOAI_DOI_TUONG as "ALL" | "LOYAL") || "ALL",
      SO_LAN_TOI_THIEU: String(x.SO_LAN_TOI_THIEU ?? 0),

      NGAY_BAT_DAU: formatDateInput(x.NGAY_BAT_DAU),
      NGAY_KET_THUC: formatDateInput(x.NGAY_KET_THUC),
      TRANG_THAI: !!x.TRANG_THAI,
      MO_TA: x.MO_TA ?? "",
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
      !form.TEN_KHUYEN_MAI.trim() ||
      !form.GIA_TRI_GIAM.trim() ||
      !form.NGAY_BAT_DAU ||
      !form.NGAY_KET_THUC
    ) {
      setErr("Vui lòng nhập đầy đủ thông tin bắt buộc.");
      return;
    }

    const giaTri = Number(form.GIA_TRI_GIAM);
    if (Number.isNaN(giaTri) || giaTri < 0 || giaTri > 100) {
      setErr("Giá trị giảm phải là số từ 0 đến 100.");
      return;
    }

    if (new Date(form.NGAY_KET_THUC) < new Date(form.NGAY_BAT_DAU)) {
      setErr("Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.");
      return;
    }

    const payload = {
      TEN_KHUYEN_MAI: form.TEN_KHUYEN_MAI.trim(),
      LOAI_GIAM_GIA: form.LOAI_GIAM_GIA,
      GIA_TRI_GIAM: giaTri,

      // Bổ sung gửi lên Backend
      LOAI_DOI_TUONG: form.LOAI_DOI_TUONG,
      SO_LAN_TOI_THIEU:
        form.LOAI_DOI_TUONG === "LOYAL"
          ? Number(form.SO_LAN_TOI_THIEU || 0)
          : 0,

      NGAY_BAT_DAU: form.NGAY_BAT_DAU,
      NGAY_KET_THUC: form.NGAY_KET_THUC,
      TRANG_THAI: form.TRANG_THAI,
      MO_TA: form.MO_TA.trim() || undefined,
    };

    if (mode === "create") {
      setMutating(true);
      try {
        await taoKhuyenMai(payload as any);
        setPage(1);
        await fetchData(1, q.trim());
        setIsModalOpen(false);
        setForm(emptyForm);
        setSuccess("Thêm khuyến mãi thành công.");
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
        setErr("Thiếu ID khuyến mãi.");
        return;
      }

      setConfirmOpen(true);
    }
  }

  async function handleConfirmUpdate(): Promise<void> {
    if (!form.ID) {
      setErr("Thiếu ID khuyến mãi.");
      return;
    }

    setConfirmOpen(false);
    setMutating(true);

    try {
      const payload = {
        TEN_KHUYEN_MAI: form.TEN_KHUYEN_MAI.trim(),
        LOAI_GIAM_GIA: form.LOAI_GIAM_GIA,
        GIA_TRI_GIAM: Number(form.GIA_TRI_GIAM),

        // Cập nhật lên Backend
        LOAI_DOI_TUONG: form.LOAI_DOI_TUONG,
        SO_LAN_TOI_THIEU:
          form.LOAI_DOI_TUONG === "LOYAL"
            ? Number(form.SO_LAN_TOI_THIEU || 0)
            : 0,

        NGAY_BAT_DAU: form.NGAY_BAT_DAU || undefined,
        NGAY_KET_THUC: form.NGAY_KET_THUC || undefined,
        TRANG_THAI: form.TRANG_THAI,
        MO_TA: form.MO_TA.trim() || undefined,
      };

      await capNhatKhuyenMai(form.ID, payload as any);
      await fetchData(page, q.trim());

      setIsModalOpen(false);
      setForm(emptyForm);
      setSuccess("Cập nhật khuyến mãi thành công.");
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

  function onDelete(x: KhuyenMai) {
    setDeleteTarget(x);
    setDeleteConfirmOpen(true);
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget?.ID) return;

    setDeleteConfirmOpen(false);
    setMutating(true);

    try {
      await xoaKhuyenMai(deleteTarget.ID);

      const newTotalItems = Math.max(0, totalItems - 1);
      const newTotalPages = Math.max(1, Math.ceil(newTotalItems / LIMIT));
      const nextPage = Math.min(page, newTotalPages);

      setDeleteTarget(null);
      setPage(nextPage);
      await fetchData(nextPage, q.trim());
      setSuccess("Xóa khuyến mãi thành công.");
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

  return (
    <div className={styles["kh-page"]}>
      <div className={styles["kh-flat"]}>
        <div className={styles["kh-header"]}>
          <h1 className={styles["kh-title"]}>Quản lý khuyến mãi</h1>
        </div>

        <div className={styles["kh-section"]}>
          <h2 className={styles["kh-subtitle"]}>Danh sách khuyến mãi</h2>

          <div className={styles["kh-toolbar"]}>
            <div className={styles["kh-toolbar-left"]}>
              <button
                className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                onClick={openCreate}
                disabled={mutating}
                type="button"
              >
                + Thêm khuyến mãi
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
                  placeholder="Tìm theo tên hoặc mô tả..."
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
                    <th className={styles["col-ten"]}>Tên khuyến mãi</th>
                    <th>Đối tượng</th>
                    <th>Giá trị</th>
                    <th>Ngày bắt đầu</th>
                    <th>Ngày kết thúc</th>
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
                      const key = String(x.ID ?? idx);

                      return (
                        <tr key={key}>
                          <td className={styles["col-stt"]}>
                            {(page - 1) * LIMIT + idx + 1}
                          </td>

                          <td className={styles["col-ten"]}>
                            <span className={styles["kh-strong"]}>
                              {x.TEN_KHUYEN_MAI ?? ""}
                            </span>
                          </td>

                          {/* Hiển thị đối tượng */}
                          <td>
                            {x.LOAI_DOI_TUONG === "LOYAL" ? (
                              <span
                                style={{ color: "#722ed1", fontWeight: 600 }}
                              >
                                Khách VIP (≥ {x.SO_LAN_TOI_THIEU} lần)
                              </span>
                            ) : (
                              <span>Tất cả KH</span>
                            )}
                          </td>

                          <td>{formatPercent(x.GIA_TRI_GIAM)}</td>

                          <td>{formatDateDisplay(x.NGAY_BAT_DAU)}</td>

                          <td>{formatDateDisplay(x.NGAY_KET_THUC)}</td>

                          <td className={styles["col-trang-thai"]}>
                            <span
                              className={`${styles["kh-badge"]} ${
                                x.TRANG_THAI
                                  ? styles["kh-badge--active"]
                                  : styles["kh-badge--inactive"]
                              }`}
                              style={{
                                fontWeight: "600",
                                padding: "6px 12px",
                                border: x.TRANG_THAI
                                  ? "1px solid #10b981"
                                  : "1px solid #ef4444",
                                color: x.TRANG_THAI ? "#047857" : "#b91c1c",
                                backgroundColor: x.TRANG_THAI
                                  ? "#d1fae5"
                                  : "#fee2e2",
                                boxShadow: "0 2px 4px rgba(0,0,0,0.08)",
                              }}
                            >
                              {x.TRANG_THAI ? "Hoạt động" : "Ngưng"}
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
              Tổng: {totalItems} khuyến mãi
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
                {mode === "create" ? "Thêm mới" : "Cập nhật"} khuyến mãi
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
                <label
                  className={styles["kh-field"]}
                  style={{ gridColumn: "span 2" }}
                >
                  <span>Tên khuyến mãi *</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.TEN_KHUYEN_MAI}
                    placeholder="Khuyến mãi mùa hè"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        TEN_KHUYEN_MAI: e.target.value,
                      }))
                    }
                  />
                </label>

                {/* KHU VỰC CẤU HÌNH ĐỐI TƯỢNG */}
                <label className={styles["kh-field"]}>
                  <span>Loại đối tượng *</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.LOAI_DOI_TUONG}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        LOAI_DOI_TUONG: e.target.value as "ALL" | "LOYAL",
                        // Reset số lần nếu chuyển về Tất cả
                        SO_LAN_TOI_THIEU:
                          e.target.value === "ALL" ? "0" : p.SO_LAN_TOI_THIEU,
                      }))
                    }
                  >
                    <option value="ALL">Tất cả khách hàng</option>
                    <option value="LOYAL">Khách hàng thân thiết (VIP)</option>
                  </select>
                </label>

                {form.LOAI_DOI_TUONG === "LOYAL" ? (
                  <label className={styles["kh-field"]}>
                    <span>Số lần sử dụng tối thiểu *</span>
                    <input
                      className={styles["kh-input"]}
                      type="number"
                      min={1}
                      value={form.SO_LAN_TOI_THIEU}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          SO_LAN_TOI_THIEU: e.target.value,
                        }))
                      }
                      placeholder="VD: 5"
                    />
                  </label>
                ) : (
                  // Ô trống để grid không bị lệch
                  <div className={styles["kh-field"]}></div>
                )}
                {/* --------------------------- */}

                <label className={styles["kh-field"]}>
                  <span>Loại giảm giá</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.LOAI_GIAM_GIA}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        LOAI_GIAM_GIA: e.target.value as LoaiGiamGiaUI,
                      }))
                    }
                  >
                    <option value="PHAN_TRAM">Phần trăm</option>
                  </select>
                </label>

                <label className={styles["kh-field"]}>
                  <span>Giá trị giảm (%) *</span>
                  <input
                    className={styles["kh-input"]}
                    type="number"
                    min={0}
                    max={100}
                    value={form.GIA_TRI_GIAM}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        GIA_TRI_GIAM: e.target.value,
                      }))
                    }
                    placeholder="VD: 10"
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Ngày bắt đầu *</span>
                  <input
                    type="date"
                    className={styles["kh-input"]}
                    value={form.NGAY_BAT_DAU}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        NGAY_BAT_DAU: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Ngày kết thúc *</span>
                  <input
                    type="date"
                    className={styles["kh-input"]}
                    value={form.NGAY_KET_THUC}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        NGAY_KET_THUC: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Trạng thái</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.TRANG_THAI ? "true" : "false"}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        TRANG_THAI: e.target.value === "true",
                      }))
                    }
                  >
                    <option value="true">Hoạt động</option>
                    <option value="false">Ngưng</option>
                  </select>
                </label>

                <label
                  className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}
                >
                  <span>Mô tả</span>
                  <textarea
                    className={styles["kh-textarea"]}
                    rows={3}
                    value={form.MO_TA}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        MO_TA: e.target.value,
                      }))
                    }
                    placeholder="Nhập mô tả khuyến mãi..."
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
                Bạn có chắc chắn muốn cập nhật khuyến mãi này không?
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
                Bạn có chắc chắn muốn xoá khuyến mãi này không?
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
