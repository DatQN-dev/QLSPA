"use client";

import * as React from "react";
import styles from "./su-kien.module.css";
import { RotateCcw, Pencil, Trash2 } from "lucide-react";

import { SuKien } from "src/app/types/events";
import {
  capNhatSuKien,
  layDanhSachSuKien,
  taoSuKien,
  xoaSuKien,
} from "src/app/services/events";

const BACKEND_URL = "http://localhost:3000";

function getImageUrl(path?: string) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  if (path.startsWith("blob:")) return path;
  return `${BACKEND_URL}${path}`;
}

function extractArray<T = any>(response: any): T[] {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  return [];
}

function extractMeta(response: any) {
  return (
    response?.meta ?? response?.data?.meta ?? response?.data?.data?.meta ?? {}
  );
}

type FormState = {
  ID?: number;
  TEN_SU_KIEN: string;
  MO_TA_NGAN: string;
  NOI_DUNG: string;
  ANH_SU_KIEN: File | null;
  ANH_SU_KIEN_URL: string;
  THOI_GIAN_BAT_DAU: string;
  THOI_GIAN_KET_THUC: string;
  DIA_DIEM: string;
};

const emptyForm: FormState = {
  TEN_SU_KIEN: "",
  MO_TA_NGAN: "",
  NOI_DUNG: "",
  ANH_SU_KIEN: null,
  ANH_SU_KIEN_URL: "",
  THOI_GIAN_BAT_DAU: "",
  THOI_GIAN_KET_THUC: "",
  DIA_DIEM: "",
};

function formatDateTime(value?: string | Date | null) {
  if (!value) return "Chưa cập nhật";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("vi-VN");
}

function toInputDateTimeLocal(value?: string | Date | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

export default function PageSuKien() {
  const LIMIT = 5;

  const [ds, setDs] = React.useState<SuKien[]>([]);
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
  const [deleteTarget, setDeleteTarget] = React.useState<SuKien | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);

  const fetchData = React.useCallback(
    async (pageToLoad = page, keyword = q.trim()) => {
      setLoading(true);
      setErr(null);

      try {
        const response = await layDanhSachSuKien(pageToLoad, LIMIT, keyword);
        const items = extractArray<SuKien>(response);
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
        console.error("Lỗi tải dữ liệu sự kiện:", e);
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
      if (form.ANH_SU_KIEN_URL.startsWith("blob:")) {
        URL.revokeObjectURL(form.ANH_SU_KIEN_URL);
      }
    };
  }, [form.ANH_SU_KIEN_URL]);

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

  function resetFormAndClose() {
    if (form.ANH_SU_KIEN_URL.startsWith("blob:")) {
      URL.revokeObjectURL(form.ANH_SU_KIEN_URL);
    }
    setForm(emptyForm);
    setIsModalOpen(false);
  }

  function openCreate() {
    setMode("create");
    setForm(emptyForm);
    setErr(null);
    setSuccess(null);
    setIsModalOpen(true);
  }

  function openEdit(x: SuKien) {
    setMode("edit");
    setForm({
      ID: x.ID,
      TEN_SU_KIEN: x.TEN_SU_KIEN ?? "",
      MO_TA_NGAN: x.MO_TA_NGAN ?? "",
      NOI_DUNG: x.NOI_DUNG ?? "",
      ANH_SU_KIEN: null,
      ANH_SU_KIEN_URL: x.ANH_SU_KIEN ?? "",
      THOI_GIAN_BAT_DAU: toInputDateTimeLocal(x.THOI_GIAN_BAT_DAU),
      THOI_GIAN_KET_THUC: toInputDateTimeLocal(x.THOI_GIAN_KET_THUC),
      DIA_DIEM: x.DIA_DIEM ?? "",
    });
    setErr(null);
    setSuccess(null);
    setIsModalOpen(true);
  }

  function onChooseFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;

    if (form.ANH_SU_KIEN_URL.startsWith("blob:")) {
      URL.revokeObjectURL(form.ANH_SU_KIEN_URL);
    }

    setForm((p) => ({
      ...p,
      ANH_SU_KIEN: file,
      ANH_SU_KIEN_URL: file ? URL.createObjectURL(file) : p.ANH_SU_KIEN_URL,
    }));
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSuccess(null);

    if (!form.TEN_SU_KIEN.trim()) {
      setErr("Vui lòng nhập tên sự kiện.");
      return;
    }

    if (!form.THOI_GIAN_BAT_DAU || !form.THOI_GIAN_KET_THUC) {
      setErr("Vui lòng nhập đầy đủ thời gian bắt đầu và kết thúc.");
      return;
    }

    if (
      new Date(form.THOI_GIAN_KET_THUC).getTime() <=
      new Date(form.THOI_GIAN_BAT_DAU).getTime()
    ) {
      setErr("Thời gian kết thúc phải lớn hơn thời gian bắt đầu.");
      return;
    }

    if (mode === "create") {
      setMutating(true);
      try {
        const payload = {
          TEN_SU_KIEN: form.TEN_SU_KIEN.trim(),
          MO_TA_NGAN: form.MO_TA_NGAN.trim() || undefined,
          NOI_DUNG: form.NOI_DUNG.trim() || undefined,
          THOI_GIAN_BAT_DAU: form.THOI_GIAN_BAT_DAU,
          THOI_GIAN_KET_THUC: form.THOI_GIAN_KET_THUC,
          DIA_DIEM: form.DIA_DIEM.trim() || undefined,
          ANH_SU_KIEN: form.ANH_SU_KIEN || undefined,
        };

        await taoSuKien(payload);
        setPage(1);
        await fetchData(1, q.trim());
        resetFormAndClose();
        setSuccess("Thêm sự kiện thành công");
      } catch (e: any) {
        console.error("Lỗi tạo sự kiện:", e?.response?.data || e);
        const msg =
          e?.response?.data?.details ||
          e?.response?.data?.message ||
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
        setErr("Thiếu ID sự kiện.");
        return;
      }

      setConfirmOpen(true);
    }
  }

  async function handleConfirmUpdate(): Promise<void> {
    if (!form.ID) {
      setErr("Thiếu ID sự kiện.");
      return;
    }

    setConfirmOpen(false);
    setMutating(true);

    try {
      const payload = {
        TEN_SU_KIEN: form.TEN_SU_KIEN.trim(),
        MO_TA_NGAN: form.MO_TA_NGAN.trim() || undefined,
        NOI_DUNG: form.NOI_DUNG.trim() || undefined,
        THOI_GIAN_BAT_DAU: form.THOI_GIAN_BAT_DAU,
        THOI_GIAN_KET_THUC: form.THOI_GIAN_KET_THUC,
        DIA_DIEM: form.DIA_DIEM.trim() || undefined,
        ANH_SU_KIEN: form.ANH_SU_KIEN || undefined,
      };

      await capNhatSuKien(form.ID, payload);
      await fetchData(page, q.trim());

      resetFormAndClose();
      setSuccess("Cập nhật sự kiện thành công");
    } catch (e: any) {
      console.error("Lỗi cập nhật sự kiện:", e?.response?.data || e);
      const msg =
        e?.response?.data?.details ||
        e?.response?.data?.message ||
        e?.message ||
        "Lỗi thao tác";

      setErr(Array.isArray(msg) ? msg.join(", ") : String(msg));
    } finally {
      setMutating(false);
    }
  }

  function onDelete(x: SuKien) {
    setDeleteTarget(x);
    setDeleteConfirmOpen(true);
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget?.ID) return;

    setDeleteConfirmOpen(false);
    setMutating(true);

    try {
      await xoaSuKien(deleteTarget.ID);

      const newTotalItems = Math.max(0, totalItems - 1);
      const newTotalPages = Math.max(1, Math.ceil(newTotalItems / LIMIT));
      const nextPage = Math.min(page, newTotalPages);

      setDeleteTarget(null);
      setPage(nextPage);
      await fetchData(nextPage, q.trim());
      setSuccess("Xoá sự kiện thành công");
    } catch (e: any) {
      console.error("Lỗi xoá sự kiện:", e);
      const msg = e?.response?.data?.message || e?.message || "Lỗi khi xoá";
      setErr(Array.isArray(msg) ? msg.join(", ") : String(msg));
    } finally {
      setMutating(false);
    }
  }

  return (
    <div className={styles["kh-page"]}>
      <div className={styles["kh-flat"]}>
        <div className={styles["kh-header"]}>
          <h1 className={styles["kh-title"]}>Quản lý sự kiện</h1>
        </div>

        <div className={styles["kh-section"]}>
          <h2 className={styles["kh-subtitle"]}>Danh sách sự kiện</h2>

          <div className={styles["kh-toolbar"]}>
            <div className={styles["kh-toolbar-left"]}>
              <button
                className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                onClick={openCreate}
                disabled={mutating}
                type="button"
              >
                + Thêm sự kiện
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
                  placeholder="Tìm theo tên sự kiện hoặc địa điểm..."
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
                    <th className={styles["col-ten"]}>Tên sự kiện</th>
                    <th className={styles["col-hinh-anh"]}>Hình ảnh</th>
                    <th className={styles["col-bat-dau"]}>Bắt đầu</th>
                    <th className={styles["col-ket-thuc"]}>Kết thúc</th>
                    <th className={styles["col-dia-diem"]}>Địa điểm</th>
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
                              {x.TEN_SU_KIEN ?? ""}
                            </span>
                          </td>

                          <td className={styles["col-hinh-anh"]}>
                            {x.ANH_SU_KIEN ? (
                              <img
                                src={getImageUrl(x.ANH_SU_KIEN)}
                                alt={x.TEN_SU_KIEN || "Ảnh sự kiện"}
                                className={styles["kh-thumb"]}
                              />
                            ) : (
                              <span className={styles["kh-muted"]}>
                                Chưa có ảnh
                              </span>
                            )}
                          </td>

                          <td className={styles["col-bat-dau"]}>
                            {formatDateTime(x.THOI_GIAN_BAT_DAU)}
                          </td>

                          <td className={styles["col-ket-thuc"]}>
                            {formatDateTime(x.THOI_GIAN_KET_THUC)}
                          </td>

                          <td className={styles["col-dia-diem"]}>
                            <span className={styles["kh-muted"]}>
                              {x.DIA_DIEM || "Chưa cập nhật"}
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
              Tổng: {totalItems} sự kiện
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
                {mode === "create" ? "Thêm mới" : "Cập nhật"} sự kiện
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
                  <span>Tên sự kiện *</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.TEN_SU_KIEN}
                    placeholder="Nhập tên sự kiện"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        TEN_SU_KIEN: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Địa điểm</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.DIA_DIEM}
                    placeholder="Nhập địa điểm"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        DIA_DIEM: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Thời gian bắt đầu *</span>
                  <input
                    type="datetime-local"
                    className={styles["kh-input"]}
                    value={form.THOI_GIAN_BAT_DAU}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        THOI_GIAN_BAT_DAU: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Thời gian kết thúc *</span>
                  <input
                    type="datetime-local"
                    className={styles["kh-input"]}
                    value={form.THOI_GIAN_KET_THUC}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        THOI_GIAN_KET_THUC: e.target.value,
                      }))
                    }
                  />
                </label>

                <label
                  className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}
                >
                  <span>Mô tả ngắn</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.MO_TA_NGAN}
                    placeholder="Nhập mô tả ngắn"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        MO_TA_NGAN: e.target.value,
                      }))
                    }
                  />
                </label>

                <label
                  className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}
                >
                  <span>Nội dung</span>
                  <textarea
                    className={styles["kh-textarea"]}
                    rows={4}
                    value={form.NOI_DUNG}
                    placeholder="Nhập nội dung sự kiện..."
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        NOI_DUNG: e.target.value,
                      }))
                    }
                  />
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
                    Hình ảnh sự kiện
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
                      {form.ANH_SU_KIEN_URL ? (
                        <img
                          src={getImageUrl(form.ANH_SU_KIEN_URL)}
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

                    {form.ANH_SU_KIEN && (
                      <div
                        style={{
                          marginTop: "8px",
                          fontSize: "13px",
                          color: "#64748b",
                        }}
                      >
                        {form.ANH_SU_KIEN.name}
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
                Bạn có chắc chắn muốn cập nhật sự kiện này không?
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
                Bạn có chắc chắn muốn xoá sự kiện{" "}
                <strong>{deleteTarget?.TEN_SU_KIEN ?? ""}</strong> không?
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
