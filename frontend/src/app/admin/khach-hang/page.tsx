"use client";

import * as React from "react";
import styles from "./khach-hang.module.css";
import { RotateCcw, Pencil, Trash2 } from "lucide-react";

import { KhachHang } from "src/app/types/khachHang";
import {
  capNhatKhachHang,
  layDanhSachKhachHang,
  taoKhachHang,
  xoaKhachHang,
} from "src/app/services/khachHang.service";

type GioiTinhUI = "" | "nam" | "nu";

type FormState = {
  ID?: number;
  HO_TEN: string;
  SO_DIEN_THOAI: string;
  EMAIL: string;
  GIOI_TINH: GioiTinhUI;
  NGAY_SINH: string;
  DIA_CHI: string;
  GHI_CHU: string;
  DANG_HOAT_DONG: boolean;
};

const emptyForm: FormState = {
  HO_TEN: "",
  SO_DIEN_THOAI: "",
  EMAIL: "",
  GIOI_TINH: "",
  NGAY_SINH: "",
  DIA_CHI: "",
  GHI_CHU: "",
  DANG_HOAT_DONG: true,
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

export default function PageKhachHang() {
  const LIMIT = 5;

  const [ds, setDs] = React.useState<KhachHang[]>([]);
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
  const [deleteTarget, setDeleteTarget] = React.useState<KhachHang | null>(
    null,
  );
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);

  const fetchData = React.useCallback(
    async (pageToLoad = page, keyword = q.trim()) => {
      setLoading(true);
      setErr(null);

      try {
        const response = await layDanhSachKhachHang(pageToLoad, LIMIT, keyword);
        const items = extractArray<KhachHang>(response);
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
        console.error("Lỗi tải dữ liệu khách hàng:", e);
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
    setErr(null);
    setSuccess(null);
    fetchData(1, "");
  }

  function openCreate() {
    setMode("create");
    setForm(emptyForm);
    setErr(null);
    setSuccess(null);
    setIsModalOpen(true);
  }

  function openEdit(x: KhachHang) {
    setMode("edit");
    setForm({
      ID: x.ID,
      HO_TEN: x.HO_TEN ?? "",
      SO_DIEN_THOAI: x.SO_DIEN_THOAI ?? "",
      EMAIL: x.EMAIL ?? "",
      GIOI_TINH: boolToGioiTinhUI(x.GIOI_TINH),
      NGAY_SINH: formatDateInput(x.NGAY_SINH),
      DIA_CHI: x.DIA_CHI ?? "",
      GHI_CHU: x.GHI_CHU ?? "",
      DANG_HOAT_DONG: !!x.DANG_HOAT_DONG,
    });
    setErr(null);
    setSuccess(null);
    setIsModalOpen(true);
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSuccess(null);

    if (!form.HO_TEN.trim()) {
      setErr("Vui lòng nhập đầy đủ Họ tên.");
      return;
    }

    // Kiểm tra SDT phải đủ 10 số nếu có nhập
    if (form.SO_DIEN_THOAI.trim() && form.SO_DIEN_THOAI.trim().length !== 10) {
      setErr("Số điện thoại phải bao gồm đúng 10 chữ số.");
      return;
    }

    if (
      form.EMAIL.trim() &&
      !form.EMAIL.trim().toLowerCase().endsWith("@gmail.com")
    ) {
      setErr("Email phải có định dạng @gmail.com (ví dụ: abc@gmail.com)");
      return;
    }

    const payload = {
      HO_TEN: form.HO_TEN.trim(),
      SO_DIEN_THOAI: form.SO_DIEN_THOAI.trim() || undefined,
      EMAIL: form.EMAIL.trim() || undefined,
      GIOI_TINH: gioiTinhToBool(form.GIOI_TINH),
      NGAY_SINH: form.NGAY_SINH || undefined,
      DIA_CHI: form.DIA_CHI.trim() || undefined,
      GHI_CHU: form.GHI_CHU.trim() || undefined,
      DANG_HOAT_DONG: form.DANG_HOAT_DONG,
    };

    if (mode === "create") {
      setMutating(true);
      try {
        await taoKhachHang(payload);
        setPage(1);
        await fetchData(1, q.trim());
        setIsModalOpen(false);
        setForm(emptyForm);
        setSuccess("Thêm khách hàng thành công");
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
        setErr("Thiếu ID khách hàng.");
        return;
      }

      setConfirmOpen(true);
    }
  }

  async function handleConfirmUpdate(): Promise<void> {
    if (!form.ID) {
      setErr("Thiếu ID khách hàng.");
      return;
    }

    setConfirmOpen(false);
    setMutating(true);

    try {
      const payload = {
        HO_TEN: form.HO_TEN.trim(),
        SO_DIEN_THOAI: form.SO_DIEN_THOAI.trim() || undefined,
        EMAIL: form.EMAIL.trim() || undefined,
        GIOI_TINH: gioiTinhToBool(form.GIOI_TINH),
        NGAY_SINH: form.NGAY_SINH || undefined,
        DIA_CHI: form.DIA_CHI.trim() || undefined,
        GHI_CHU: form.GHI_CHU.trim() || undefined,
        DANG_HOAT_DONG: form.DANG_HOAT_DONG,
      };

      await capNhatKhachHang(form.ID, payload);
      await fetchData(page, q.trim());

      setIsModalOpen(false);
      setForm(emptyForm);
      setSuccess("Cập nhật khách hàng thành công");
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

  function onDelete(x: KhachHang) {
    setDeleteTarget(x);
    setDeleteConfirmOpen(true);
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget?.ID) return;

    setDeleteConfirmOpen(false);
    setMutating(true);

    try {
      await xoaKhachHang(deleteTarget.ID);

      const newTotalItems = Math.max(0, totalItems - 1);
      const newTotalPages = Math.max(1, Math.ceil(newTotalItems / LIMIT));
      const nextPage = Math.min(page, newTotalPages);

      setDeleteTarget(null);
      setPage(nextPage);
      await fetchData(nextPage, q.trim());
      setSuccess("Xoá khách hàng thành công");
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
          <h1 className={styles["kh-title"]}>Quản lý khách hàng</h1>
        </div>

        <div className={styles["kh-section"]}>
          <h2 className={styles["kh-subtitle"]}>Danh sách khách hàng</h2>

          <div className={styles["kh-toolbar"]}>
            <div className={styles["kh-toolbar-left"]}>
              <button
                className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                onClick={openCreate}
                disabled={mutating}
                type="button"
              >
                + Thêm khách hàng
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
                  placeholder="Tìm theo tên, SĐT, email hoặc địa chỉ..."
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
                    <th className={styles["col-sdt"]}>Số điện thoại</th>
                    <th className={styles["col-email"]}>Email</th>
                    <th className={styles["col-dia-chi"]}>Địa chỉ</th>
                    <th className={styles["col-trang-thai"]}>Trạng thái</th>
                    <th className={styles["col-actions"]}>Thao tác</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className={styles["kh-empty"]}>
                        Đang tải...
                      </td>
                    </tr>
                  ) : ds.length === 0 ? (
                    <tr>
                      <td colSpan={7} className={styles["kh-empty"]}>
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
                              {x.HO_TEN ?? ""}
                            </span>
                          </td>

                          <td className={styles["col-sdt"]}>
                            {x.SO_DIEN_THOAI ?? "—"}
                          </td>

                          <td className={styles["col-email"]}>
                            {x.EMAIL ?? "—"}
                          </td>

                          <td className={styles["col-dia-chi"]}>
                            <span className={styles["kh-muted"]}>
                              {x.DIA_CHI || "Chưa cập nhật"}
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
              Tổng: {totalItems} khách hàng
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
                {mode === "create" ? "Thêm mới" : "Cập nhật"} khách hàng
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
                  <span>Ngày sinh</span>
                  <input
                    type="date"
                    className={styles["kh-input"]}
                    value={form.NGAY_SINH}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        NGAY_SINH: e.target.value,
                      }))
                    }
                  />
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
                    <option value="true">Hoạt động</option>
                    <option value="false">Ngưng</option>
                  </select>
                </label>

                <label
                  className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}
                >
                  <span>Địa chỉ</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.DIA_CHI}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        DIA_CHI: e.target.value,
                      }))
                    }
                    placeholder="Nhập địa chỉ khách hàng..."
                  />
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
                      setForm((p) => ({
                        ...p,
                        GHI_CHU: e.target.value,
                      }))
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
                Bạn có chắc chắn muốn cập nhật khách hàng này không?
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
                Bạn có chắc chắn muốn xoá khách hàng này không?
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
