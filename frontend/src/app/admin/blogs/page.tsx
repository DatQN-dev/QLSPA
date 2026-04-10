"use client";

import * as React from "react";
import styles from "./blog.module.css";
// Cập nhật thêm Pencil và Trash2 cho 2 nút sửa, xóa
import { RotateCcw, Pencil, Trash2 } from "lucide-react";

import type { Blog } from "src/app/types/blog";
import {
  capNhatBlog,
  layDanhSachBlog,
  taoBlog,
  xoaBlog,
} from "src/app/services/blog.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

type FormState = {
  ID?: number;
  MA_BLOG: string;
  TIEU_DE: string;
  TOM_TAT: string;
  NOI_DUNG: string;
  HINH_ANH_URL?: string;
  SLUG: string;
  DANG_HIEN_THI: boolean;
};

const emptyForm: FormState = {
  MA_BLOG: "",
  TIEU_DE: "",
  TOM_TAT: "",
  NOI_DUNG: "",
  HINH_ANH_URL: "",
  SLUG: "",
  DANG_HIEN_THI: true,
};

function normalizeImagePath(path?: string | null) {
  if (!path) return "";
  const trimmed = String(path).trim();
  if (!trimmed) return "";

  if (
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    return `${API_BASE_URL}${trimmed}`;
  }

  return `${API_BASE_URL}/${trimmed}`;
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

function taoMaBlogTiepTheo(dsBlog: Blog[]) {
  if (!dsBlog || dsBlog.length === 0) return "BL01";

  const maxSo = dsBlog.reduce((max, item) => {
    const ma = String(item.MA_BLOG ?? "")
      .trim()
      .toUpperCase();

    const match = ma.match(/^BL(\d+)$/);
    const so = match ? parseInt(match[1], 10) : 0;
    return so > max ? so : max;
  }, 0);

  return `BL${String(maxSo + 1).padStart(2, "0")}`;
}

function taoSlug(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function buildUpdatePayloadFromForm(
  form: FormState,
  selectedFile: File | null,
): FormData {
  const payload = new FormData();

  payload.append("MA_BLOG", form.MA_BLOG.trim().toUpperCase());
  payload.append("TIEU_DE", form.TIEU_DE.trim());
  payload.append("TOM_TAT", form.TOM_TAT.trim());
  payload.append("NOI_DUNG", form.NOI_DUNG.trim());
  payload.append("SLUG", (form.SLUG || taoSlug(form.TIEU_DE)).trim());
  payload.append("DANG_HIEN_THI", String(form.DANG_HIEN_THI));

  if (selectedFile) {
    payload.append("HINH_ANH", selectedFile);
  }

  return payload;
}

function getErrorMessage(error: unknown, fallback = "Lỗi thao tác") {
  const e = error as {
    response?: {
      data?: {
        details?: string[] | string;
        message?: string[] | string;
      };
    };
    message?: string;
  };

  const msg =
    e?.response?.data?.details ||
    e?.response?.data?.message ||
    e?.message ||
    fallback;

  return Array.isArray(msg) ? msg.join(", ") : String(msg);
}

export default function PageBlog() {
  const LIMIT = 5;

  const [ds, setDs] = React.useState<Blog[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [mutating, setMutating] = React.useState(false);

  const [err, setErr] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const [q, setQ] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [totalItems, setTotalItems] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);

  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [mode, setMode] = React.useState<"create" | "edit">("create");
  const [form, setForm] = React.useState<FormState>(emptyForm);
  const [detail, setDetail] = React.useState<Blog | null>(null);

  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState("");
  const [previewError, setPreviewError] = React.useState(false);

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<Blog | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);

  const successTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const clearBlobPreview = React.useCallback((url?: string) => {
    if (url && url.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
  }, []);

  const showSuccess = React.useCallback((message: string) => {
    setErr(null);
    setSuccessMsg(message);

    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
    }

    successTimerRef.current = setTimeout(() => {
      setSuccessMsg(null);
    }, 3000);
  }, []);

  React.useEffect(() => {
    return () => {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    return () => {
      clearBlobPreview(previewUrl);
    };
  }, [previewUrl, clearBlobPreview]);

  const fetchData = React.useCallback(
    async (pageToLoad = page, keyword = q.trim()) => {
      setLoading(true);
      setErr(null);

      try {
        const response = await layDanhSachBlog(pageToLoad, LIMIT, keyword);

        const items = extractArray<Blog>(response);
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
        console.error("Lỗi tải dữ liệu blog:", e);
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

  function resetFileState() {
    clearBlobPreview(previewUrl);
    setSelectedFile(null);
    setPreviewUrl("");
    setPreviewError(false);
  }

  function onSearch() {
    setErr(null);
    setSuccessMsg(null);
    setPage(1);
    fetchData(1, q.trim());
  }

  function onRefresh() {
    setErr(null);
    setSuccessMsg(null);
    setQ("");
    setPage(1);
    fetchData(1, "");
  }

  function openCreate() {
    setMode("create");
    setErr(null);
    setSuccessMsg(null);
    resetFileState();

    setForm({
      ...emptyForm,
      MA_BLOG: taoMaBlogTiepTheo(ds),
      DANG_HIEN_THI: true,
    });

    setIsModalOpen(true);
  }

  function openEdit(x: Blog) {
    setMode("edit");
    setErr(null);
    setSuccessMsg(null);
    resetFileState();

    setForm({
      ID: x.ID,
      MA_BLOG: x.MA_BLOG ?? "",
      TIEU_DE: x.TIEU_DE ?? "",
      TOM_TAT: x.TOM_TAT ?? "",
      NOI_DUNG: x.NOI_DUNG ?? "",
      HINH_ANH_URL: x.HINH_ANH_URL ?? "",
      SLUG: x.SLUG ?? "",
      DANG_HIEN_THI: !!x.DANG_HIEN_THI,
    });

    const currentImage = normalizeImagePath(x.HINH_ANH_URL);
    setPreviewUrl(currentImage);
    setPreviewError(false);
    setIsModalOpen(true);
  }

  function openDetail(x: Blog) {
    setDetail(x);
  }

  function onChooseFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErr("Vui lòng chọn file hình ảnh hợp lệ.");
      return;
    }

    clearBlobPreview(previewUrl);

    const blobUrl = URL.createObjectURL(file);
    setErr(null);
    setSelectedFile(file);
    setPreviewUrl(blobUrl);
    setPreviewError(false);
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    if (!form.MA_BLOG.trim() || !form.TIEU_DE.trim() || !form.NOI_DUNG.trim()) {
      setErr("Vui lòng nhập đầy đủ Mã blog, Tiêu đề và Nội dung.");
      return;
    }

    if (mode === "create") {
      setMutating(true);

      try {
        const payload = buildUpdatePayloadFromForm(form, selectedFile);
        await taoBlog(payload);

        setPage(1);
        await fetchData(1, q.trim());

        setIsModalOpen(false);
        setForm(emptyForm);
        resetFileState();
        showSuccess("Thêm blog thành công.");
      } catch (e) {
        setErr(getErrorMessage(e, "Lỗi thêm blog"));
      } finally {
        setMutating(false);
      }

      return;
    }

    if (mode === "edit") {
      if (!form.ID) {
        setErr("Thiếu ID blog.");
        return;
      }

      setConfirmOpen(true);
    }
  }

  async function handleConfirmUpdate() {
    if (!form.ID) {
      setErr("Thiếu ID blog.");
      return;
    }

    setConfirmOpen(false);
    setMutating(true);

    try {
      const payload = buildUpdatePayloadFromForm(form, selectedFile);
      await capNhatBlog(form.ID, payload);
      await fetchData(page, q.trim());

      setIsModalOpen(false);
      setForm(emptyForm);
      resetFileState();
      showSuccess("Cập nhật blog thành công.");
    } catch (e) {
      setErr(getErrorMessage(e, "Lỗi cập nhật blog"));
    } finally {
      setMutating(false);
    }
  }

  function onDelete(x: Blog) {
    setDeleteTarget(x);
    setDeleteConfirmOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget?.ID) return;

    setDeleteConfirmOpen(false);
    setMutating(true);

    try {
      const deletedCode = deleteTarget.MA_BLOG ?? "";
      await xoaBlog(deleteTarget.ID);

      const newTotalItems = Math.max(0, totalItems - 1);
      const newTotalPages = Math.max(1, Math.ceil(newTotalItems / LIMIT));
      const nextPage = Math.min(page, newTotalPages);

      setDeleteTarget(null);
      setPage(nextPage);
      await fetchData(nextPage, q.trim());

      showSuccess(
        deletedCode
          ? `Xóa blog ${deletedCode} thành công.`
          : "Xóa blog thành công.",
      );
    } catch (e) {
      setErr(getErrorMessage(e, "Lỗi khi xoá"));
    } finally {
      setMutating(false);
    }
  }

  return (
    <div className={styles["kh-page"]}>
      <div className={styles["kh-flat"]}>
        <div className={styles["kh-header"]}>
          <h1 className={styles["kh-title"]}>Quản lý blog</h1>
        </div>

        <div className={styles["kh-section"]}>
          <h2 className={styles["kh-subtitle"]}>Danh sách blog</h2>

          <div className={styles["kh-toolbar"]}>
            <div className={styles["kh-toolbar-left"]}>
              <button
                className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                onClick={openCreate}
                disabled={mutating}
                type="button"
              >
                + Thêm blog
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
                  placeholder="Tìm theo mã, tiêu đề, tóm tắt, slug..."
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

          {successMsg && (
            <div
              className={styles["kh-alert"]}
              style={{
                marginTop: 12,
                background: "#eafaf0",
                border: "1px solid #b7ebc6",
                color: "#18794e",
              }}
            >
              {successMsg}
            </div>
          )}

          <div className={styles["kh-table-wrap"]}>
            <div className={styles["kh-table-scroll"]}>
              <table className={styles["kh-table"]}>
                <thead>
                  <tr>
                    <th className={styles["col-stt"]}>STT</th>
                    <th className={styles["col-ma"]}>Mã blog</th>
                    <th className={styles["col-ten"]}>Tiêu đề</th>
                    <th className={styles["col-hinh-anh"]}>Hình ảnh</th>
                    <th className={styles["col-loai"]}>Slug</th>
                    <th className={styles["col-gia"]}>Tóm tắt</th>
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
                      const key = String(x.ID ?? x.MA_BLOG ?? idx);
                      const imageSrc = normalizeImagePath(x.HINH_ANH_URL);

                      return (
                        <tr key={key}>
                          <td className={styles["col-stt"]}>
                            {(page - 1) * LIMIT + idx + 1}
                          </td>

                          <td className={styles["col-ma"]}>
                            <span className={styles["kh-strong"]}>
                              {x.MA_BLOG ?? ""}
                            </span>
                          </td>

                          <td className={styles["col-ten"]}>
                            {x.TIEU_DE ?? ""}
                          </td>

                          <td className={styles["col-hinh-anh"]}>
                            {imageSrc ? (
                              <img
                                src={imageSrc}
                                alt={x.TIEU_DE ?? "Ảnh blog"}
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

                          <td className={styles["col-loai"]}>
                            <span className={styles["kh-muted"]}>
                              {x.SLUG || "Chưa cập nhật"}
                            </span>
                          </td>

                          <td className={styles["col-gia"]}>
                            <span className={styles["kh-muted"]}>
                              {x.TOM_TAT || "Chưa cập nhật"}
                            </span>
                          </td>

                          <td className={styles["col-trang-thai"]}>
                            <span
                              className={`${styles["kh-badge"]} ${
                                x.DANG_HIEN_THI
                                  ? styles["kh-badge--active"]
                                  : styles["kh-badge--inactive"]
                              }`}
                            >
                              {x.DANG_HIEN_THI ? "Hiển thị" : "Ẩn"}
                            </span>
                          </td>

                          <td className={styles["col-actions"]}>
                            <div
                              style={{
                                display: "flex",
                                gap: "8px",
                                justifyContent: "center",
                              }}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEdit(x);
                                }}
                                style={{
                                  background: "#fff",
                                  border: "1px solid #91caff",
                                  color: "#1677ff",
                                  borderRadius: "4px",
                                  padding: "4px 8px",
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                                title="Chỉnh sửa"
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDelete(x);
                                }}
                                style={{
                                  background: "#fff",
                                  border: "1px solid #ffa39e",
                                  color: "#ff4d4f",
                                  borderRadius: "4px",
                                  padding: "4px 8px",
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                                title="Xóa"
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
              Tổng: {totalItems} blog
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
                {mode === "create" ? "Thêm mới" : "Cập nhật"} blog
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
                  <span>Mã blog *</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.MA_BLOG}
                    readOnly={mode === "create"}
                    disabled={mode === "edit"}
                    placeholder={mode === "create" ? "Tự động tạo" : "VD: BL01"}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        MA_BLOG: e.target.value.toUpperCase(),
                      }))
                    }
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Tiêu đề *</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.TIEU_DE}
                    placeholder="Tiêu đề blog..."
                    onChange={(e) =>
                      setForm((p) => {
                        const title = e.target.value;
                        return {
                          ...p,
                          TIEU_DE: title,
                          SLUG: taoSlug(title),
                        };
                      })
                    }
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Slug</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.SLUG}
                    placeholder="slug-bai-viet"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        SLUG: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className={styles["kh-switch"]}>
                  <input
                    type="checkbox"
                    checked={form.DANG_HIEN_THI}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        DANG_HIEN_THI: e.target.checked,
                      }))
                    }
                  />
                  <span>Đang hiển thị</span>
                </label>

                {/* --- KHUNG UPLOAD HÌNH ẢNH HÌNH VUÔNG --- */}
                <div
                  className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{ alignSelf: "flex-start", marginBottom: "8px" }}
                  >
                    Hình ảnh
                  </span>

                  <label
                    style={{
                      width: "150px",
                      height: "150px",
                      border: "1px dashed #d9d9d9",
                      borderRadius: "8px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      backgroundColor: "#fafafa",
                      overflow: "hidden",
                      position: "relative",
                    }}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={onChooseFile}
                      style={{ display: "none" }}
                    />

                    {previewUrl && !previewError ? (
                      <img
                        src={previewUrl}
                        alt="Preview"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                        onError={() => setPreviewError(true)}
                      />
                    ) : (
                      <span style={{ color: "#8c8c8c", fontSize: "14px" }}>
                        Chọn tệp
                      </span>
                    )}
                  </label>

                  {previewUrl && previewError && (
                    <div
                      className={styles["kh-alert"]}
                      style={{ marginTop: "8px", width: "100%" }}
                    >
                      Không thể tải ảnh xem trước.
                    </div>
                  )}
                </div>
                {/* -------------------------------------- */}

                <label
                  className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}
                >
                  <span>Tóm tắt</span>
                  <textarea
                    className={styles["kh-textarea"]}
                    rows={3}
                    value={form.TOM_TAT}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        TOM_TAT: e.target.value,
                      }))
                    }
                    placeholder="Nhập tóm tắt blog..."
                  />
                </label>

                <label
                  className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}
                >
                  <span>Nội dung *</span>
                  <textarea
                    className={styles["kh-textarea"]}
                    rows={8}
                    value={form.NOI_DUNG}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        NOI_DUNG: e.target.value,
                      }))
                    }
                    placeholder="Nhập nội dung blog..."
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
                Bạn có chắc chắn muốn cập nhật blog này không?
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
                Bạn có chắc chắn muốn xoá blog{" "}
                <strong>{deleteTarget?.MA_BLOG ?? ""}</strong> không?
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
              <div className={styles["kh-modal-title"]}>Chi tiết blog</div>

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
                <DetailRow label="Mã blog" value={detail.MA_BLOG} />
                <DetailRow label="Tiêu đề" value={detail.TIEU_DE} />
                <DetailRow label="Slug" value={detail.SLUG} />
                <DetailRow
                  label="Trạng thái"
                  value={detail.DANG_HIEN_THI ? "Hiển thị" : "Ẩn"}
                />
                <DetailRow
                  label="Hình ảnh"
                  value={detail.HINH_ANH_URL}
                  full
                  isImage
                />
                <DetailRow
                  label="Tóm tắt"
                  value={detail.TOM_TAT}
                  full
                  isTextarea
                />
                <DetailRow
                  label="Nội dung"
                  value={detail.NOI_DUNG}
                  full
                  isTextarea
                />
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
  isImage,
}: {
  label: string;
  value?: string | null;
  full?: boolean;
  isTextarea?: boolean;
  isImage?: boolean;
}) {
  const imageSrc = isImage ? normalizeImagePath(value ?? "") : "";
  const [imgError, setImgError] = React.useState(false);

  return (
    <div
      className={`${styles["kh-field"]} ${
        full ? styles["kh-field--full"] : ""
      }`}
    >
      <span>{label}</span>

      {isImage ? (
        <div
          className={`${styles["kh-input"]} ${styles["kh-readonly"]} ${styles["kh-image-box"]}`}
        >
          {imageSrc && !imgError ? (
            <img
              src={imageSrc}
              alt={label}
              className={styles["sp-detail-image"]}
              onError={() => setImgError(true)}
            />
          ) : (
            "Chưa cập nhật"
          )}
        </div>
      ) : (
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
      )}
    </div>
  );
}
