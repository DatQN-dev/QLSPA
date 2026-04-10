"use client";

import * as React from "react";
import styles from "./dich-vu.module.css";
import { RotateCcw, Pencil, Trash2 } from "lucide-react";

import { DichVu } from "src/app/types/dichVu";
import { LoaiDichVu } from "src/app/types/loaiDichVu";
import {
  capNhatDichVu,
  layDanhSachDichVu,
  taoDichVu,
  xoaDichVu,
} from "src/app/services/dichVu.service";
import { layDanhSachLoaiDichVu } from "src/app/services/loaiDichVu.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

type FormState = {
  ID?: number;
  TEN_DICH_VU: string;
  MO_TA: string;
  GIA_DICH_VU: string;
  THOI_LUONG_PHUT: string;
  LOAI_DICH_VU_ID: string;
  DANG_HOAT_DONG: boolean;
  HINH_ANH_URL?: string;
};

const emptyForm: FormState = {
  TEN_DICH_VU: "",
  MO_TA: "",
  GIA_DICH_VU: "",
  THOI_LUONG_PHUT: "",
  LOAI_DICH_VU_ID: "",
  DANG_HOAT_DONG: true,
  HINH_ANH_URL: "",
};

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

function taoMaDichVuTiepTheo(dsDichVu: DichVu[]) {
  if (!dsDichVu || dsDichVu.length === 0) return "DV01";

  const maxSo = dsDichVu.reduce((max, item) => {
    const ma = String(item.MA_DICH_VU ?? "")
      .trim()
      .toUpperCase();

    const match = ma.match(/^DV(\d+)$/);
    const so = match ? parseInt(match[1], 10) : 0;

    return so > max ? so : max;
  }, 0);

  const soTiepTheo = maxSo + 1;
  return `DV${String(soTiepTheo).padStart(2, "0")}`;
}

export default function PageDichVu() {
  const LIMIT = 5;

  const [ds, setDs] = React.useState<DichVu[]>([]);
  const [dsLoai, setDsLoai] = React.useState<LoaiDichVu[]>([]);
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
  const [deleteTarget, setDeleteTarget] = React.useState<DichVu | null>(null);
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

  const fetchData = React.useCallback(
    async (pageToLoad = page, keyword = q.trim()) => {
      setLoading(true);
      setErr(null);

      try {
        const [response, resLoai] = await Promise.all([
          layDanhSachDichVu(pageToLoad, LIMIT, keyword),
          layDanhSachLoaiDichVu(),
        ]);

        const items = extractArray<DichVu>(response);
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
        setDsLoai(extractArray<LoaiDichVu>(resLoai));
        setTotalItems(safeTotalItems || 0);
        setTotalPages(safeTotalPages || 1);
        setPage(safeCurrentPage || 1);
      } catch (e) {
        console.error("Lỗi tải dữ liệu dịch vụ:", e);
        setErr("Lỗi tải dữ liệu. Vui lòng kiểm tra API.");
        setDs([]);
        setDsLoai([]);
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
    return () => {
      if (previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function onSearch() {
    setSuccess(null);
    setPage(1);
    fetchData(1, q.trim());
  }

  function onRefresh() {
    setQ("");
    setErr(null);
    setSuccess(null);
    setPage(1);
    fetchData(1, "");
  }

  function resetFileState() {
    if (previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl("");
  }

  function openCreate() {
    setMode("create");
    setForm({
      ...emptyForm,
    });
    setErr(null);
    setSuccess(null);
    resetFileState();
    setIsModalOpen(true);
  }

  function openEdit(x: DichVu) {
    setMode("edit");
    setForm({
      ID: x.ID,
      TEN_DICH_VU: x.TEN_DICH_VU ?? "",
      MO_TA: x.MO_TA ?? "",
      GIA_DICH_VU: String(x.GIA_DICH_VU ?? ""),
      THOI_LUONG_PHUT: String(x.THOI_LUONG_PHUT ?? ""),
      LOAI_DICH_VU_ID: String(x.LOAI_DICH_VU_ID ?? ""),
      DANG_HOAT_DONG: !!x.DANG_HOAT_DONG,
      HINH_ANH_URL: x.HINH_ANH_URL ?? "",
    });
    setErr(null);
    setSuccess(null);
    resetFileState();
    setPreviewUrl(getImageSrc(x.HINH_ANH_URL));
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

    if (!form.TEN_DICH_VU.trim() || !form.LOAI_DICH_VU_ID) {
      setErr("Vui lòng nhập đầy đủ Tên dịch vụ và Loại dịch vụ.");
      return;
    }

    if (mode === "create") {
      setMutating(true);

      try {
        const payload = new FormData();
        payload.append("MA_DICH_VU", taoMaDichVuTiepTheo(ds));
        payload.append("TEN_DICH_VU", form.TEN_DICH_VU.trim());
        payload.append("MO_TA", form.MO_TA.trim());
        payload.append("GIA_DICH_VU", String(Number(form.GIA_DICH_VU) || 0));
        payload.append(
          "THOI_LUONG_PHUT",
          String(Number(form.THOI_LUONG_PHUT) || 0),
        );
        payload.append("LOAI_DICH_VU_ID", String(Number(form.LOAI_DICH_VU_ID)));
        payload.append("DANG_HOAT_DONG", String(form.DANG_HOAT_DONG));

        if (selectedFile) {
          payload.append("HINH_ANH", selectedFile);
        }

        await taoDichVu(payload);
        setPage(1);
        await fetchData(1, q.trim());
        setIsModalOpen(false);
        setForm(emptyForm);
        resetFileState();
        showSuccess("Thêm dịch vụ thành công.");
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
        setErr("Thiếu ID dịch vụ.");
        return;
      }

      setConfirmOpen(true);
    }
  }

  async function handleConfirmUpdate(): Promise<void> {
    if (!form.ID) {
      setErr("Thiếu ID dịch vụ.");
      return;
    }

    setConfirmOpen(false);
    setMutating(true);
    setErr(null);
    setSuccess(null);

    try {
      const current = ds.find((item) => item.ID === form.ID);

      const payload = new FormData();
      payload.append(
        "MA_DICH_VU",
        String(current?.MA_DICH_VU ?? "")
          .trim()
          .toUpperCase(),
      );
      payload.append("TEN_DICH_VU", form.TEN_DICH_VU.trim());
      payload.append("MO_TA", form.MO_TA.trim());
      payload.append("GIA_DICH_VU", String(Number(form.GIA_DICH_VU) || 0));
      payload.append(
        "THOI_LUONG_PHUT",
        String(Number(form.THOI_LUONG_PHUT) || 0),
      );
      payload.append("LOAI_DICH_VU_ID", String(Number(form.LOAI_DICH_VU_ID)));
      payload.append("DANG_HOAT_DONG", String(form.DANG_HOAT_DONG));

      if (selectedFile) {
        payload.append("HINH_ANH", selectedFile);
      }

      await capNhatDichVu(form.ID, payload);
      await fetchData(page, q.trim());

      setIsModalOpen(false);
      setForm(emptyForm);
      resetFileState();
      showSuccess("Cập nhật dịch vụ thành công.");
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

  function onDelete(x: DichVu) {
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
      await xoaDichVu(deleteTarget.ID);

      const newTotalItems = Math.max(0, totalItems - 1);
      const newTotalPages = Math.max(1, Math.ceil(newTotalItems / LIMIT));
      const nextPage = Math.min(page, newTotalPages);

      setDeleteTarget(null);
      setPage(nextPage);
      await fetchData(nextPage, q.trim());
      showSuccess("Xoá dịch vụ thành công.");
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
          <h1 className={styles["kh-title"]}>Quản lý dịch vụ</h1>
        </div>

        <div className={styles["kh-section"]}>
          <h2 className={styles["kh-subtitle"]}>Danh sách dịch vụ</h2>

          <div className={styles["kh-toolbar"]}>
            <div className={styles["kh-toolbar-left"]}>
              <button
                className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                onClick={openCreate}
                disabled={mutating}
                type="button"
              >
                + Thêm dịch vụ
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
                  placeholder="Tìm theo tên, mô tả hoặc hình ảnh dịch vụ..."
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
                    <th className={styles["col-ten"]}>Tên dịch vụ</th>
                    <th className={styles["col-hinh-anh"]}>Hình ảnh</th>
                    <th className={styles["col-loai"]}>Loại dịch vụ</th>
                    <th className={styles["col-gia"]}>Giá (đ)</th>
                    <th className={styles["col-thoi-luong"]}>Thời lượng</th>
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
                      const key = String(x.ID ?? x.MA_DICH_VU ?? idx);
                      const imageSrc = getImageSrc(x.HINH_ANH_URL);

                      return (
                        <tr key={key}>
                          <td className={styles["col-stt"]}>
                            {(page - 1) * LIMIT + idx + 1}
                          </td>

                          <td className={styles["col-ten"]}>
                            <span className={styles["kh-strong"]}>
                              {x.TEN_DICH_VU ?? ""}
                            </span>
                          </td>

                          <td className={styles["col-hinh-anh"]}>
                            {imageSrc ? (
                              <img
                                src={imageSrc}
                                alt={x.TEN_DICH_VU ?? "Ảnh dịch vụ"}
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
                              {x.LOAI_DICH_VU?.TEN_LOAI || "Chưa cập nhật"}
                            </span>
                          </td>

                          <td className={styles["col-gia"]}>
                            {(x.GIA_DICH_VU ?? 0).toLocaleString("vi-VN")}
                          </td>

                          <td className={styles["col-thoi-luong"]}>
                            {x.THOI_LUONG_PHUT ?? 0} phút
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
              Tổng: {totalItems} dịch vụ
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
                {mode === "create" ? "Thêm mới" : "Cập nhật"} dịch vụ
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
                {/* CỘT HÌNH ẢNH Ở TRÊN CÙNG ĐỂ CĂN GIỮA ĐẸP MẮT */}
                <div
                  className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    marginBottom: "16px",
                  }}
                >
                  <span
                    style={{ alignSelf: "flex-start", marginBottom: "8px" }}
                  >
                    Hình ảnh
                  </span>
                  <label
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "140px",
                      height: "140px",
                      border: "2px dashed #cbd5e1",
                      borderRadius: "12px",
                      cursor: "pointer",
                      backgroundColor: "#f8fafc",
                      overflow: "hidden",
                      transition: "all 0.2s ease",
                    }}
                  >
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
                          fontWeight: "bold",
                        }}
                      >
                        + Chọn tệp
                      </span>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={onChooseFile}
                      style={{ display: "none" }}
                    />
                  </label>
                </div>

                <label className={styles["kh-field"]}>
                  <span>Tên dịch vụ *</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.TEN_DICH_VU}
                    placeholder="Tên dịch vụ..."
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        TEN_DICH_VU: e.target.value,
                      }))
                    }
                  />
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
                      }))
                    }
                  >
                    <option value="">-- Chọn loại dịch vụ --</option>
                    {dsLoai.map((l) => (
                      <option key={l.ID} value={String(l.ID)}>
                        {l.TEN_LOAI}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={styles["kh-field"]}>
                  <span>Giá dịch vụ (đ)</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.GIA_DICH_VU}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        GIA_DICH_VU: e.target.value.replace(/\D/g, ""),
                      }))
                    }
                    placeholder="Ví dụ: 200000"
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Thời lượng (phút)</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.THOI_LUONG_PHUT}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        THOI_LUONG_PHUT: e.target.value.replace(/\D/g, ""),
                      }))
                    }
                    placeholder="Ví dụ: 60"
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
                  <span>Mô tả chi tiết</span>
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
                    placeholder="Nhập mô tả dịch vụ..."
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
                Bạn có chắc chắn muốn cập nhật dịch vụ này không?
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
                Bạn có chắc chắn muốn xoá dịch vụ{" "}
                <strong>{deleteTarget?.TEN_DICH_VU ?? ""}</strong> không?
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
