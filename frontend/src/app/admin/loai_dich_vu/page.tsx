"use client";

import * as React from "react";
import styles from "./loai-dich-vu.module.css";
import { Pencil, RotateCcw, Trash2 } from "lucide-react";

import { LoaiDichVu } from "src/app/types/loaiDichVu";
import {
  capNhatLoaiDichVu,
  layDanhSachLoaiDichVu,
  taoLoaiDichVu,
  xoaLoaiDichVu,
} from "src/app/services/loaiDichVu.service";

function normalizeText(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

type FormState = {
  ID?: number;
  TEN_LOAI: string;
  MO_TA: string;
};

const emptyForm: FormState = {
  TEN_LOAI: "",
  MO_TA: "",
};

function extractArray<T>(response: unknown): T[] {
  const res = response as
    | T[]
    | { data?: T[] | { data?: T[] } | { result?: T[] }; result?: T[] }
    | null
    | undefined;

  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray((res?.data as { data?: T[] })?.data))
    return (res?.data as { data?: T[] }).data || [];
  if (Array.isArray((res?.data as { result?: T[] })?.result))
    return (res?.data as { result?: T[] }).result || [];
  if (Array.isArray(res?.result)) return res.result;
  return [];
}

export default function PageLoaiDichVu() {
  const LIMIT = 5;

  const [ds, setDs] = React.useState<LoaiDichVu[]>([]);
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
  const [detail, setDetail] = React.useState<LoaiDichVu | null>(null);

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<LoaiDichVu | null>(
    null,
  );
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);

  React.useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(null), 3000);
    return () => clearTimeout(timer);
  }, [success]);

  function showSuccess(message: string) {
    setErr(null);
    setSuccess(message);
  }

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    setErr(null);

    try {
      const response = await layDanhSachLoaiDichVu();
      const items = extractArray<LoaiDichVu>(response);

      setDs(items);
      setTotalItems(items.length);
      setTotalPages(Math.max(1, Math.ceil(items.length / LIMIT)));
      setPage((prev) =>
        Math.min(prev, Math.max(1, Math.ceil(items.length / LIMIT))),
      );
    } catch (e) {
      console.error("Lỗi tải loại dịch vụ:", e);
      setErr("Không thể tải danh sách loại dịch vụ.");
      setDs([]);
      setTotalItems(0);
      setTotalPages(1);
      setPage(1);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = React.useMemo(() => {
    const key = normalizeText(q);
    if (!key) return ds;

    return ds.filter((x) => {
      const ma = normalizeText(x.MA_LOAI ?? "");
      const ten = normalizeText(x.TEN_LOAI ?? "");
      const moTa = normalizeText(x.MO_TA ?? "");
      return ma.includes(key) || ten.includes(key) || moTa.includes(key);
    });
  }, [ds, q]);

  React.useEffect(() => {
    const pages = Math.max(1, Math.ceil(filtered.length / LIMIT));
    setTotalItems(filtered.length);
    setTotalPages(pages);
    setPage((prev) => Math.min(prev, pages));
  }, [filtered]);

  const paginatedData = React.useMemo(() => {
    const start = (page - 1) * LIMIT;
    return filtered.slice(start, start + LIMIT);
  }, [filtered, page]);

  function onSearch() {
    setPage(1);
  }

  function onRefresh() {
    setQ("");
    setErr(null);
    setSuccess(null);
    setPage(1);
    fetchData();
  }

  function openCreate() {
    setMode("create");
    setForm(emptyForm);
    setErr(null);
    setSuccess(null);
    setIsModalOpen(true);
  }

  function openEdit(x: LoaiDichVu) {
    setMode("edit");
    setForm({
      ID: x.ID,
      TEN_LOAI: x.TEN_LOAI ?? "",
      MO_TA: x.MO_TA ?? "",
    });
    setErr(null);
    setSuccess(null);
    setIsModalOpen(true);
  }

  function openDetail(x: LoaiDichVu) {
    setDetail(x);
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSuccess(null);

    if (!form.TEN_LOAI.trim()) {
      setErr("Vui lòng nhập tên loại dịch vụ.");
      return;
    }

    if (mode === "create") {
      setMutating(true);
      try {
        const payload = {
          TEN_LOAI: form.TEN_LOAI.trim(),
          MO_TA: form.MO_TA.trim() || undefined,
        };

        await taoLoaiDichVu(payload);
        setPage(1);
        await fetchData();
        setIsModalOpen(false);
        setForm(emptyForm);
        showSuccess("Thêm loại dịch vụ thành công.");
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
        setErr("Thiếu ID loại dịch vụ.");
        return;
      }

      setConfirmOpen(true);
    }
  }

  async function handleConfirmUpdate(): Promise<void> {
    if (!form.ID) {
      setErr("Thiếu ID loại dịch vụ.");
      return;
    }

    setConfirmOpen(false);
    setMutating(true);
    setErr(null);
    setSuccess(null);

    try {
      const payload = {
        TEN_LOAI: form.TEN_LOAI.trim(),
        MO_TA: form.MO_TA.trim() || undefined,
      };

      await capNhatLoaiDichVu(form.ID, payload);
      await fetchData();

      setIsModalOpen(false);
      setForm(emptyForm);
      showSuccess("Cập nhật loại dịch vụ thành công.");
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

  function onDelete(x: LoaiDichVu) {
    setDeleteTarget(x);
    setDeleteConfirmOpen(true);
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget?.ID) return;

    setDeleteConfirmOpen(false);
    setMutating(true);
    setErr(null);
    setSuccess(null);

    try {
      await xoaLoaiDichVu(deleteTarget.ID);

      const newTotalItems = Math.max(0, totalItems - 1);
      const newTotalPages = Math.max(1, Math.ceil(newTotalItems / LIMIT));
      const nextPage = Math.min(page, newTotalPages);

      setDeleteTarget(null);
      setPage(nextPage);
      await fetchData();
      showSuccess("Xoá loại dịch vụ thành công.");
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
          <h1 className={styles["kh-title"]}>Quản lý loại dịch vụ</h1>
        </div>

        <div className={styles["kh-section"]}>
          <h2 className={styles["kh-subtitle"]}>Danh sách loại dịch vụ</h2>

          <div className={styles["kh-toolbar"]}>
            <div className={styles["kh-toolbar-left"]}>
              <button
                className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                onClick={openCreate}
                disabled={mutating}
                type="button"
              >
                + Thêm loại dịch vụ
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
                  placeholder="Tìm theo mã, tên hoặc mô tả..."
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
                    <th className={styles["col-ma"]}>Mã loại</th>
                    <th className={styles["col-ten"]}>Tên loại dịch vụ</th>
                    <th className={styles["col-dia-chi"]}>Mô tả</th>
                    <th className={styles["col-actions"]}>Thao tác</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className={styles["kh-empty"]}>
                        Đang tải...
                      </td>
                    </tr>
                  ) : paginatedData.length === 0 ? (
                    <tr>
                      <td colSpan={5} className={styles["kh-empty"]}>
                        Không có dữ liệu
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((x, idx) => {
                      const key = String(x.ID ?? x.MA_LOAI ?? idx);

                      return (
                        <tr key={key}>
                          <td className={styles["col-stt"]}>
                            {(page - 1) * LIMIT + idx + 1}
                          </td>

                          <td className={styles["col-ma"]}>
                            <span className={styles["kh-strong"]}>
                              {x.MA_LOAI ?? ""}
                            </span>
                          </td>

                          <td className={styles["col-ten"]}>
                            <button
                              type="button"
                              className={styles["kh-link-btn"]}
                              onClick={() => openDetail(x)}
                            >
                              {x.TEN_LOAI ?? ""}
                            </button>
                          </td>

                          <td className={styles["col-dia-chi"]}>
                            <span className={styles["kh-muted"]}>
                              {x.MO_TA || "Chưa cập nhật"}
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
              Tổng: {totalItems} loại dịch vụ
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
                {mode === "create" ? "Thêm mới" : "Cập nhật"} loại dịch vụ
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
                  <span>Tên loại dịch vụ *</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.TEN_LOAI}
                    placeholder="Ví dụ: Chăm sóc da"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        TEN_LOAI: e.target.value,
                      }))
                    }
                  />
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
                    placeholder="Nhập mô tả loại dịch vụ..."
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
                Bạn có chắc chắn muốn cập nhật loại dịch vụ này không?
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
                Bạn có chắc chắn muốn xoá loại dịch vụ{" "}
                <strong>{deleteTarget?.TEN_LOAI ?? ""}</strong> không?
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

      {detail && (
        <div className={styles["kh-modal-overlay"]}>
          <div className={styles["kh-modal"]}>
            <div className={styles["kh-modal-header"]}>
              <div className={styles["kh-modal-title"]}>
                Chi tiết loại dịch vụ
              </div>

              <button
                className={styles["kh-icon-btn"]}
                onClick={() => setDetail(null)}
                type="button"
              >
                ✕
              </button>
            </div>

            <div className={styles["kh-form"]}>
              <div className={styles["kh-grid"]}>
                <DetailRow label="Mã loại" value={detail.MA_LOAI} />
                <DetailRow label="Tên loại dịch vụ" value={detail.TEN_LOAI} />
                <DetailRow label="Mô tả" value={detail.MO_TA} full isTextarea />
              </div>

              <div className={styles["kh-modal-actions"]}>
                <button
                  className={`${styles["kh-btn"]} ${styles["kh-btn-soft"]}`}
                  onClick={() => setDetail(null)}
                  type="button"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({
  label,
  value,
  full,
  isTextarea,
}: {
  label: string;
  value?: string | null;
  full?: boolean;
  isTextarea?: boolean;
}) {
  return (
    <div
      className={`${styles["kh-field"]} ${
        full ? styles["kh-field--full"] : ""
      }`}
    >
      <span>{label}</span>
      <div
        className={
          isTextarea
            ? `${styles["kh-textarea"]} ${styles["kh-readonly"]}`
            : `${styles["kh-input"]} ${styles["kh-readonly"]}`
        }
        style={{ minHeight: isTextarea ? 96 : 42 }}
      >
        {value || (isTextarea ? "—" : "Chưa cập nhật")}
      </div>
    </div>
  );
}
