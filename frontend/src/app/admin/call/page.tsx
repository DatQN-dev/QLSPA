"use client";

import * as React from "react";
import { io, Socket } from "socket.io-client";
// Chỉ import Type của Agora
import type {
  IAgoraRTCClient,
  IMicrophoneAudioTrack,
  ICameraVideoTrack,
} from "agora-rtc-sdk-ng";

import {
  BellRing,
  CheckCircle2,
  Loader2,
  PhoneCall,
  PhoneOff,
  RefreshCcw,
  Search,
  XCircle,
  Mic,
  MicOff,
  Video,
  VideoOff,
} from "lucide-react";

import styles from "./call.module.css";
import {
  AcceptConsultCallResponse,
  chapNhanYeuCauGoi,
  ConsultCallRequest,
  getConsultCallSocketUrl,
  ketThucCuocGoi,
  layDanhSachYeuCauGoi,
  tuChoiYeuCauGoi,
} from "src/app/services/call.service";

function extractArray<T = any>(response: any): T[] {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  return [];
}

function extractMeta(response: any) {
  return (
    response?.pagination ??
    response?.meta ??
    response?.data?.pagination ??
    response?.data?.meta ??
    {}
  );
}

function formatDateTime(value?: string | null) {
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--";
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function getStatusLabel(status: string) {
  switch (status) {
    case "PENDING":
      return "Chờ phản hồi";
    case "RINGING":
      return "Đang rung";
    case "ACCEPTED":
      return "Đã nhận";
    case "REJECTED":
      return "Đã từ chối";
    case "CANCELLED":
      return "Khách đã huỷ";
    case "ENDED":
      return "Đã kết thúc";
    default:
      return status;
  }
}

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả" },
  { value: "PENDING", label: "Chờ phản hồi" },
  { value: "ACCEPTED", label: "Đã nhận" },
  { value: "REJECTED", label: "Đã từ chối" },
  { value: "CANCELLED", label: "Khách đã huỷ" },
  { value: "ENDED", label: "Đã kết thúc" },
];

export default function AdminConsultCallPage() {
  const LIMIT = 10;

  const [items, setItems] = React.useState<ConsultCallRequest[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [mutating, setMutating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalItems, setTotalItems] = React.useState(0);
  const [status, setStatus] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [detail, setDetail] = React.useState<ConsultCallRequest | null>(null);
  const [adminId, setAdminId] = React.useState(
    process.env.NEXT_PUBLIC_ADMIN_ID || "1",
  );
  const [activeCall, setActiveCall] =
    React.useState<AcceptConsultCallResponse | null>(null);
  const socketRef = React.useRef<Socket | null>(null);

  const clientRef = React.useRef<IAgoraRTCClient | null>(null);
  const localAudioTrackRef = React.useRef<IMicrophoneAudioTrack | null>(null);
  const localVideoTrackRef = React.useRef<ICameraVideoTrack | null>(null);
  const [isMicOn, setIsMicOn] = React.useState(true);
  const [isCamOn, setIsCamOn] = React.useState(true);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [agoraError, setAgoraError] = React.useState<string | null>(null);

  const APP_ID = "8253c79f65a9446b969bb756893595ed";

  const fetchData = React.useCallback(
    async (
      pageToLoad = page,
      keyword = search.trim(),
      statusFilter = status,
    ) => {
      setLoading(true);
      setError(null);
      try {
        const response = await layDanhSachYeuCauGoi({
          page: pageToLoad,
          limit: LIMIT,
          search: keyword || undefined,
          status: statusFilter || undefined,
        });
        const rows = extractArray<ConsultCallRequest>(response);
        const meta = extractMeta(response);
        setItems(rows);
        setTotalItems(Number(meta.total || rows.length || 0));
        setTotalPages(Number(meta.totalPages || 1));
        setPage(Number(meta.page || pageToLoad || 1));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Không tải được danh sách yêu cầu gọi.",
        );
      } finally {
        setLoading(false);
      }
    },
    [page, search, status],
  );

  React.useEffect(() => {
    fetchData(page);
  }, [fetchData, page]);

  React.useEffect(() => {
    const socket = io(getConsultCallSocketUrl(), {
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("consult_call:join_admin");
    });

    socket.on("consult_call:new", (payload: ConsultCallRequest) => {
      setToast(`Yêu cầu mới từ ${payload?.HO_TEN || "khách hàng"}`);
      setItems((prev) => [
        payload,
        ...prev.filter((item) => item.ID !== payload.ID),
      ]);
      setTotalItems((prev) => prev + 1);
    });

    socket.on("consult_call:updated", (payload: ConsultCallRequest) => {
      setItems((prev) =>
        prev.map((item) => (item.ID === payload.ID ? payload : item)),
      );
      setDetail((prev) => (prev?.ID === payload.ID ? payload : prev));
    });

    socket.on("consult_call:cancelled", (payload: ConsultCallRequest) => {
      setItems((prev) =>
        prev.map((item) => (item.ID === payload.ID ? payload : item)),
      );
      setDetail((prev) => (prev?.ID === payload.ID ? payload : prev));
      if (activeCall?.request?.ID === payload.ID) {
        leaveAgoraCall();
        setToast("Khách hàng đã huỷ cuộc gọi.");
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      leaveAgoraCall();
    };
  }, []);

  React.useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const startAgoraCall = async (roomCode: string) => {
    setAgoraError(null);
    try {
      const AgoraRTC = (await import("agora-rtc-sdk-ng")).default;
      const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
      clientRef.current = client;

      client.on("user-published", async (user, mediaType) => {
        await client.subscribe(user, mediaType);
        if (mediaType === "video") user.videoTrack?.play("admin-remote-video");
        if (mediaType === "audio") user.audioTrack?.play();
      });

      await client.join(APP_ID, roomCode, null, null);

      const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      const videoTrack = await AgoraRTC.createCameraVideoTrack();

      localAudioTrackRef.current = audioTrack;
      localVideoTrackRef.current = videoTrack;

      videoTrack.play("admin-local-video");
      await client.publish([audioTrack, videoTrack]);

      setIsMicOn(true);
      setIsCamOn(true);
    } catch (err) {
      console.error("Lỗi khởi tạo Agora Admin:", err);
      setAgoraError(
        "Không thể bật Camera/Mic. Vui lòng cấp quyền trên trình duyệt.",
      );
    }
  };

  const leaveAgoraCall = () => {
    localAudioTrackRef.current?.close();
    localVideoTrackRef.current?.close();
    clientRef.current?.leave();
    setActiveCall(null);
    setAgoraError(null);
  };

  const toggleMic = async () => {
    if (localAudioTrackRef.current) {
      await localAudioTrackRef.current.setEnabled(!isMicOn);
      setIsMicOn(!isMicOn);
    }
  };

  const toggleCam = async () => {
    if (localVideoTrackRef.current) {
      await localVideoTrackRef.current.setEnabled(!isCamOn);
      setIsCamOn(!isCamOn);
    }
  };

  async function handleSearch() {
    setPage(1);
    await fetchData(1, search.trim(), status);
  }
  async function handleRefresh() {
    setSuccess(null);
    await fetchData(page, search.trim(), status);
  }

  async function handleAccept(request: ConsultCallRequest) {
    setMutating(true);
    setError(null);
    try {
      const response = await chapNhanYeuCauGoi(request.ID, {
        PROVIDER: "AGORA",
        ADMIN_ID: Number(adminId),
      });
      setActiveCall(response);
      setDetail(response.request);
      setIsFullscreen(true);
      setSuccess(
        `Đã nhận cuộc gọi từ ${response.request.HO_TEN}. Đang kết nối...`,
      );
      setItems((prev) =>
        prev.map((item) =>
          item.ID === response.request.ID ? response.request : item,
        ),
      );
      if (response.roomCode) {
        startAgoraCall(response.roomCode);
      } else {
        setAgoraError("Lỗi hệ thống: Không tìm thấy Room Code.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể nhận cuộc gọi.");
    } finally {
      setMutating(false);
    }
  }

  async function handleReject(request: ConsultCallRequest) {
    setMutating(true);
    setError(null);
    try {
      const response = await tuChoiYeuCauGoi(request.ID, {
        ADMIN_ID: Number(adminId),
        REASON: "Admin hiện đang bận. Vui lòng thử lại sau.",
      });
      setItems((prev) =>
        prev.map((item) => (item.ID === response.ID ? response : item)),
      );
      setDetail((prev) => (prev?.ID === response.ID ? response : prev));
      setSuccess(`Đã từ chối yêu cầu ${response.MA_YEU_CAU}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể từ chối yêu cầu.",
      );
    } finally {
      setMutating(false);
    }
  }

  async function handleEndCall(request: ConsultCallRequest) {
    setMutating(true);
    setError(null);
    try {
      const response = await ketThucCuocGoi(request.ID, {
        ADMIN_ID: Number(adminId),
        REASON: "Admin đã kết thúc cuộc gọi",
      });
      setItems((prev) =>
        prev.map((item) => (item.ID === response.ID ? response : item)),
      );
      setDetail((prev) => (prev?.ID === response.ID ? response : prev));
      setSuccess(`Đã kết thúc cuộc gọi ${response.MA_YEU_CAU}.`);
      setIsFullscreen(false);
      leaveAgoraCall();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể kết thúc cuộc gọi.",
      );
    } finally {
      setMutating(false);
    }
  }

  const pendingCount = React.useMemo(
    () => items.filter((item) => item.TRANG_THAI === "PENDING").length,
    [items],
  );

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <div className={styles.headerCard}>
          <div>
            <p className={styles.eyebrow}>Trung tâm quản lý cuộc gọi</p>
            <h1 className={styles.title}>Tư vấn trực tuyến</h1>
            <p className={styles.description}>
              Tiếp nhận và xử lý yêu cầu gọi video từ khách hàng.
            </p>
          </div>
          <div className={styles.summaryCard}>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>Đang chờ</span>
              <strong
                className={styles.summaryValue}
                style={{ color: "#ea580c" }}
              >
                {pendingCount}
              </strong>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>Tổng số</span>
              <strong className={styles.summaryValue}>{totalItems}</strong>
            </div>
          </div>
        </div>

        {toast && (
          <div className={styles.toast}>
            <BellRing size={20} /> {toast}
          </div>
        )}

        {error && <div className={styles.alertError}>{error}</div>}
        {success && <div className={styles.alertSuccess}>{success}</div>}

        <div className={styles.layout}>
          <section className={styles.leftCard}>
            <div className={styles.toolbar}>
              <div className={styles.searchWrap}>
                <Search size={18} className={styles.searchIcon} />
                <input
                  className={styles.input}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSearch();
                  }}
                  placeholder="Tìm mã, số điện thoại..."
                />
              </div>

              <select
                className={styles.select}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                className={styles.actionButton}
                type="button"
                onClick={handleSearch}
              >
                <Search size={18} /> Tìm
              </button>
              <button
                className={styles.softButton}
                type="button"
                onClick={handleRefresh}
              >
                <RefreshCcw size={18} /> Làm mới
              </button>
            </div>

            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Mã YC</th>
                    <th>Khách hàng</th>
                    <th>Số điện thoại</th>
                    <th>Trạng thái</th>
                    <th>Thời gian</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td
                        colSpan={6}
                        style={{ textAlign: "center", padding: "2rem" }}
                      >
                        <Loader2 size={24} className={styles.spin} />
                      </td>
                    </tr>
                  ) : items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        style={{
                          textAlign: "center",
                          padding: "2rem",
                          color: "#64748b",
                        }}
                      >
                        Chưa có dữ liệu
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => {
                      const canAccept = item.TRANG_THAI === "PENDING";
                      const canReject = ["PENDING", "RINGING"].includes(
                        item.TRANG_THAI,
                      );
                      const canEnd = item.TRANG_THAI === "ACCEPTED";
                      return (
                        <tr key={item.ID} onClick={() => setDetail(item)}>
                          <td>
                            <strong className={styles.code}>
                              {item.MA_YEU_CAU}
                            </strong>
                          </td>
                          <td>
                            <div className={styles.customerCell}>
                              <strong>{item.HO_TEN}</strong>
                              <span>{item.NOI_DUNG || "Không có ghi chú"}</span>
                            </div>
                          </td>
                          <td>{item.SO_DIEN_THOAI}</td>
                          <td>
                            <span
                              className={`${styles.statusBadge} ${styles[`status${item.TRANG_THAI}`] || ""}`}
                            >
                              {getStatusLabel(item.TRANG_THAI)}
                            </span>
                          </td>
                          <td>{formatDateTime(item.CREATED_AT)}</td>
                          <td>
                            <div className={styles.inlineActions}>
                              <button
                                type="button"
                                className={styles.iconApprove}
                                disabled={!canAccept || mutating}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAccept(item);
                                }}
                                title="Nhận"
                              >
                                <PhoneCall size={18} />
                              </button>
                              <button
                                type="button"
                                className={styles.iconReject}
                                disabled={!canReject || mutating}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleReject(item);
                                }}
                                title="Từ chối"
                              >
                                <XCircle size={18} />
                              </button>
                              <button
                                type="button"
                                className={styles.iconEnd}
                                disabled={!canEnd || mutating}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEndCall(item);
                                }}
                                title="Kết thúc"
                              >
                                <PhoneOff size={18} />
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

            <div className={styles.pagination}>
              <div style={{ color: "#64748b", fontWeight: "bold" }}>
                Tổng: {totalItems} bản ghi
              </div>
              <div className={styles.paginationControls}>
                <button
                  className={styles.pageButton}
                  disabled={page <= 1 || loading}
                  onClick={() => setPage(1)}
                >
                  «
                </button>
                <button
                  className={styles.pageButton}
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  ‹
                </button>
                <span className={styles.pageCurrent}>{page}</span>
                <button
                  className={styles.pageButton}
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  ›
                </button>
                <button
                  className={styles.pageButton}
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage(totalPages)}
                >
                  »
                </button>
              </div>
            </div>
          </section>

          <aside className={styles.rightCard}>
            <div className={styles.detailHeader}>
              <p className={styles.eyebrow}>Chi tiết yêu cầu</p>
              <h2 className={styles.detailTitle}>
                {detail?.MA_YEU_CAU || "Vui lòng chọn yêu cầu"}
              </h2>
            </div>

            {detail ? (
              <div>
                <div className={styles.metaBox}>
                  <span className={styles.metaLabel}>Khách hàng</span>
                  <strong className={styles.metaValue}>
                    {detail.HO_TEN} - {detail.SO_DIEN_THOAI}
                  </strong>
                </div>
                <div className={styles.metaBox}>
                  <span className={styles.metaLabel}>Tạo lúc</span>
                  <strong className={styles.metaValue}>
                    {formatDateTime(detail.CREATED_AT)}
                  </strong>
                </div>

                <div className={styles.noteBox}>
                  <span className={styles.metaLabel}>Nội dung</span>
                  <p className={styles.noteText}>
                    {detail.NOI_DUNG || "Không có nội dung"}
                  </p>
                </div>

                {/* Nút mở lại fullscreen nếu đang trong cuộc gọi */}
                {activeCall?.request?.ID === detail.ID &&
                  detail.TRANG_THAI === "ACCEPTED" && !isFullscreen && (
                    <div style={{ marginTop: "20px" }}>
                      <button
                        onClick={() => setIsFullscreen(true)}
                        className={styles.primaryButton}
                        style={{ width: "100%" }}
                      >
                        <PhoneCall size={18} /> Mở lại màn hình cuộc gọi
                      </button>
                    </div>
                  )}
              </div>
            ) : (
              <div className={styles.emptyDetail}>
                <Search size={32} opacity={0.3} />
                <span>Bấm vào một hàng bên trái để xem chi tiết</span>
              </div>
            )}
          </aside>
        </div>
      </div>
      {/* === FULLSCREEN VIDEO CALL OVERLAY === */}
      {isFullscreen && activeCall && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            backgroundColor: "#0f172a",
            display: "flex",
            flexDirection: "column",
            fontFamily: '"Times New Roman", serif',
          }}
        >
          {/* Header bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "16px 24px",
              backgroundColor: "rgba(0,0,0,0.5)",
            }}
          >
            <div style={{ color: "white" }}>
              <div style={{ fontSize: "1.1rem", fontWeight: "bold" }}>
                Cuộc gọi tư vấn — {activeCall.request?.HO_TEN || "Khách hàng"}
              </div>
              <div style={{ fontSize: "0.9rem", color: "#94a3b8" }}>
                {activeCall.request?.SO_DIEN_THOAI || ""}
              </div>
            </div>
            <button
              onClick={() => setIsFullscreen(false)}
              style={{
                padding: "8px 16px",
                backgroundColor: "#334155",
                color: "white",
                border: "1px solid #475569",
                cursor: "pointer",
                fontFamily: '"Times New Roman", serif',
                fontWeight: "bold",
                fontSize: "0.95rem",
              }}
            >
              Thu nhỏ
            </button>
          </div>

          {agoraError && (
            <div
              style={{
                color: "#ef4444",
                padding: "12px 24px",
                fontWeight: "bold",
                backgroundColor: "rgba(239,68,68,0.1)",
              }}
            >
              {agoraError}
            </div>
          )}

          {/* Video area */}
          <div
            style={{
              flex: 1,
              display: "flex",
              gap: "16px",
              padding: "16px 24px",
              minHeight: 0,
            }}
          >
            {/* Remote video (khách hàng) */}
            <div
              id="admin-remote-video"
              style={{
                flex: 1,
                backgroundColor: "#1e293b",
                position: "relative",
                border: "1px solid #334155",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  background: "rgba(0,0,0,0.7)",
                  padding: "8px 16px",
                  color: "white",
                  fontSize: "14px",
                  fontWeight: "bold",
                  letterSpacing: "1px",
                  zIndex: 1,
                }}
              >
                KHÁCH HÀNG
              </div>
            </div>

            {/* Local video (admin) */}
            <div
              id="admin-local-video"
              style={{
                width: "280px",
                backgroundColor: "#1e293b",
                position: "relative",
                border: "1px solid #334155",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  background: "rgba(0,0,0,0.7)",
                  padding: "8px 16px",
                  color: "white",
                  fontSize: "14px",
                  fontWeight: "bold",
                  letterSpacing: "1px",
                  zIndex: 1,
                }}
              >
                ADMIN
              </div>
            </div>
          </div>

          {/* Controls bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: "16px",
              padding: "20px 24px",
              backgroundColor: "rgba(0,0,0,0.5)",
            }}
          >
            <button
              onClick={toggleMic}
              style={{
                padding: "12px 28px",
                border: "1px solid transparent",
                backgroundColor: isMicOn ? "#3b82f6" : "#ef4444",
                color: "white",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontFamily: '"Times New Roman", serif',
                fontWeight: "bold",
                fontSize: "1.05rem",
              }}
            >
              {isMicOn ? (
                <>
                  <Mic size={20} /> TẮT MIC
                </>
              ) : (
                <>
                  <MicOff size={20} /> BẬT MIC
                </>
              )}
            </button>

            <button
              onClick={toggleCam}
              style={{
                padding: "12px 28px",
                border: "1px solid transparent",
                backgroundColor: isCamOn ? "#3b82f6" : "#ef4444",
                color: "white",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontFamily: '"Times New Roman", serif',
                fontWeight: "bold",
                fontSize: "1.05rem",
              }}
            >
              {isCamOn ? (
                <>
                  <Video size={20} /> TẮT CAM
                </>
              ) : (
                <>
                  <VideoOff size={20} /> BẬT CAM
                </>
              )}
            </button>

            <button
              onClick={() => {
                if (detail) handleEndCall(detail);
              }}
              disabled={mutating}
              style={{
                padding: "12px 28px",
                border: "1px solid transparent",
                backgroundColor: "#ef4444",
                color: "white",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontFamily: '"Times New Roman", serif',
                fontWeight: "bold",
                fontSize: "1.05rem",
              }}
            >
              <PhoneOff size={20} /> KẾT THÚC
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
