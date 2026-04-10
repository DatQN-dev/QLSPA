"use client";

import * as React from "react";
import styles from "./lien-he.module.css";
import { RotateCcw, Eye } from "lucide-react"; // Đã thêm icon Eye

const API_URL = "http://localhost:3000";
const LIMIT = 5;

type LienHeItem = {
  ID: number;
  HO_TEN: string;
  EMAIL: string;
  SO_DIEN_THOAI?: string | null;
  TIEU_DE?: string | null;
  NOI_DUNG: string;
  DA_DOC: boolean;
  createdAt?: string;
  updatedAt?: string;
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

function formatDateTime(value?: string) {
  if (!value) return "Chưa cập nhật";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Chưa cập nhật";

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function PageLienHe() {
  const [ds, setDs] = React.useState<LienHeItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [mutating, setMutating] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  const [q, setQ] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [totalItems, setTotalItems] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);

  const [detail, setDetail] = React.useState<LienHeItem | null>(null);

  const unreadCount = React.useMemo(
    () => ds.filter((item) => !item.DA_DOC).length,
    [ds],
  );

  const fetchData = React.useCallback(
    async (pageToLoad = page, keyword = q.trim()) => {
      setLoading(true);
      setErr(null);

      try {
        const url = `${API_URL}/lien-he?page=${pageToLoad}&limit=${LIMIT}&keyword=${encodeURIComponent(
          keyword,
        )}`;

        const res = await fetch(url, { cache: "no-store" });
        const json = await res.json();

        const items = extractArray<LienHeItem>(json);
        const meta = extractMeta(json) as {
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
      } catch (error) {
        console.error("Lỗi tải danh sách liên hệ:", error);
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

  function onSearch() {
    setPage(1);
    fetchData(1, q.trim());
  }

  function onRefresh() {
    setQ("");
    setPage(1);
    fetchData(1, "");
  }

  async function handleMarkRead(item: LienHeItem) {
    try {
      setMutating(true);

      const res = await fetch(`${API_URL}/lien-he/${item.ID}/read`, {
        method: "PATCH",
      });

      if (!res.ok) {
        throw new Error("Không thể cập nhật trạng thái đã đọc");
      }

      setDs((prev) =>
        prev.map((x) => (x.ID === item.ID ? { ...x, DA_DOC: true } : x)),
      );

      setDetail((prev) =>
        prev && prev.ID === item.ID ? { ...prev, DA_DOC: true } : prev,
      );
    } catch (error) {
      console.error("Lỗi đánh dấu đã đọc:", error);
      setErr("Không thể đánh dấu liên hệ là đã đọc.");
    } finally {
      setMutating(false);
    }
  }

  async function openDetail(item: LienHeItem) {
    setDetail(item);

    if (!item.DA_DOC) {
      await handleMarkRead(item);
    }
  }

  return (
    <div className={styles["kh-page"]}>
      <div className={styles["kh-flat"]}>
        <div className={styles["kh-header"]}>
          <div>
            <h1 className={styles["kh-title"]}>Quản lý liên hệ</h1>
            <p className={styles["kh-header-desc"]}>
              Danh sách tin nhắn khách hàng gửi từ trang liên hệ
            </p>
          </div>

          <div className={styles["kh-stat-chip"]}>Chưa đọc: {unreadCount}</div>
        </div>

        <div className={styles["kh-section"]}>
          <h2 className={styles["kh-subtitle"]}>Danh sách liên hệ</h2>

          <div className={styles["kh-toolbar"]}>
            <div className={styles["kh-toolbar-left"]}>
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
                  placeholder="Tìm theo tên, email, số điện thoại, tiêu đề..."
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

          <div className={styles["kh-table-wrap"]}>
            <div className={styles["kh-table-scroll"]}>
              <table className={styles["kh-table"]}>
                <thead>
                  <tr>
                    <th className={styles["col-stt"]}>STT</th>
                    <th className={styles["col-ten"]}>Họ tên</th>
                    <th className={styles["col-email"]}>Email</th>
                    <th className={styles["col-sdt"]}>Số điện thoại</th>
                    <th className={styles["col-tieu-de"]}>Tiêu đề</th>
                    <th className={styles["col-ngay"]}>Ngày gửi</th>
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
                              {x.HO_TEN}
                            </span>
                          </td>

                          <td className={styles["col-email"]}>
                            {x.EMAIL || "—"}
                          </td>

                          <td className={styles["col-sdt"]}>
                            {x.SO_DIEN_THOAI || "—"}
                          </td>

                          <td className={styles["col-tieu-de"]}>
                            <span className={styles["kh-muted"]}>
                              {x.TIEU_DE || "Chưa có tiêu đề"}
                            </span>
                          </td>

                          <td className={styles["col-ngay"]}>
                            {formatDateTime(x.createdAt)}
                          </td>

                          <td className={styles["col-trang-thai"]}>
                            <span
                              className={`${styles["kh-badge"]} ${
                                x.DA_DOC
                                  ? styles["kh-badge--active"]
                                  : styles["kh-badge--warning"]
                              }`}
                            >
                              {x.DA_DOC ? "Đã đọc" : "Chưa đọc"}
                            </span>
                          </td>

                          <td className={styles["col-actions"]}>
                            {/* Đã thay thế Menu Dropdown bằng Icon Mắt */}
                            <button
                              type="button"
                              className={`${styles["kh-btn"]} ${styles["kh-btn-icon"]} ${styles["kh-btn-soft"]}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                openDetail(x);
                              }}
                              title="Xem chi tiết"
                            >
                              <Eye size={18} />
                            </button>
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
              Tổng: {totalItems} liên hệ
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

      {detail && (
        <div className={styles["kh-modal-overlay"]}>
          <div className={styles["kh-modal"]}>
            <div className={styles["kh-modal-header"]}>
              <div className={styles["kh-modal-title"]}>
                Chi tiết liên hệ #{detail.ID}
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
                <DetailRow label="Họ và tên" value={detail.HO_TEN} />
                <DetailRow label="Email" value={detail.EMAIL} />
                <DetailRow
                  label="Số điện thoại"
                  value={detail.SO_DIEN_THOAI || "Chưa cập nhật"}
                />
                <DetailRow
                  label="Tiêu đề"
                  value={detail.TIEU_DE || "Chưa cập nhật"}
                />
                <DetailRow
                  label="Ngày gửi"
                  value={formatDateTime(detail.createdAt)}
                />

                {/* Custom Box Trạng Thái Có Màu Ở Viền */}
                <div className={`${styles["kh-field"]}`}>
                  <span
                    style={{
                      fontSize: "13px",
                      color: "#6b7280",
                      marginBottom: "4px",
                      display: "block",
                    }}
                  >
                    Trạng thái
                  </span>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      minHeight: "36px",
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "4px 12px",
                        borderRadius: "20px",
                        fontSize: "13px",
                        fontWeight: 600,
                        border: `1.5px solid ${detail.DA_DOC ? "#10b981" : "#f59e0b"}`,
                        color: detail.DA_DOC ? "#10b981" : "#d97706",
                        backgroundColor: detail.DA_DOC ? "#ecfdf5" : "#fffbeb",
                      }}
                    >
                      {detail.DA_DOC ? "Đã đọc" : "Chưa đọc"}
                    </span>
                  </div>
                </div>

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

// Component DetailRow được làm gọn lại
function DetailRow({
  label,
  value,
  full,
  isTextarea,
}: {
  label: string;
  value?: string;
  full?: boolean;
  isTextarea?: boolean;
}) {
  return (
    <div
      className={`${styles["kh-field"]} ${
        full ? styles["kh-field--full"] : ""
      }`}
    >
      <span
        style={{
          fontSize: "13px",
          color: "#6b7280",
          marginBottom: "4px",
          display: "block",
        }}
      >
        {label}
      </span>
      <div
        className={
          isTextarea
            ? `${styles["kh-textarea"]} ${styles["kh-readonly"]}`
            : `${styles["kh-input"]} ${styles["kh-readonly"]}`
        }
        // Giảm chiều cao và padding để làm gọn form
        style={{
          minHeight: isTextarea ? 80 : 36,
          padding: "8px 12px",
          fontSize: "14px",
          whiteSpace: "pre-wrap",
          backgroundColor: "#f9fafb",
          border: "1px solid #e5e7eb",
          borderRadius: "6px",
        }}
      >
        {value || (isTextarea ? "—" : "Chưa cập nhật")}
      </div>
    </div>
  );
}
