"use client";

import * as React from "react";
import { io, Socket } from "socket.io-client";
import Image from "next/image";
import Link from "next/link";
// 1. Import Agora SDK và các Type cần thiết
import type {
  IAgoraRTCClient,
  IMicrophoneAudioTrack,
  ICameraVideoTrack,
} from "agora-rtc-sdk-ng";
import {
  CheckCircle2,
  Loader2,
  PhoneCall,
  PhoneOff,
  RefreshCcw,
  Waves,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Home, // Thêm icon Home
} from "lucide-react";

import styles from "./call.module.css";
import {
  ConsultCallRequest,
  getConsultCallSocketUrl,
  huyYeuCauGoi,
  layChiTietYeuCauGoi,
  taoYeuCauGoi,
} from "../services/call.service";

type RequestFormState = {
  HO_TEN: string;
  SO_DIEN_THOAI: string;
  NOI_DUNG: string;
};

const emptyForm: RequestFormState = {
  HO_TEN: "",
  SO_DIEN_THOAI: "",
  NOI_DUNG: "",
};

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

function getStatusText(status?: string | null) {
  switch (status) {
    case "PENDING":
      return "Đang chờ chuyên viên phản hồi";
    case "RINGING":
      return "Chuyên viên đang chuẩn bị nhận cuộc gọi";
    case "ACCEPTED":
      return "Chuyên viên đã kết nối";
    case "REJECTED":
      return "Yêu cầu hiện chưa thể xử lý";
    case "CANCELLED":
      return "Yêu cầu đã bị huỷ";
    case "ENDED":
      return "Cuộc gọi đã kết thúc";
    default:
      return "Chưa có trạng thái";
  }
}

function onlyPhoneDigits(value: string) {
  return value.replace(/[^\d+]/g, "");
}

export default function ConsultCallRequestPage() {
  const [form, setForm] = React.useState<RequestFormState>(emptyForm);
  const [request, setRequest] = React.useState<ConsultCallRequest | null>(null);
  const [socketConnected, setSocketConnected] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [callStartedAt, setCallStartedAt] = React.useState<number | null>(null);

  const socketRef = React.useRef<Socket | null>(null);

  // === CÁC STATE VÀ REF CHO AGORA (WEBRTC) ===
  const clientRef = React.useRef<IAgoraRTCClient | null>(null);
  const localAudioTrackRef = React.useRef<IMicrophoneAudioTrack | null>(null);
  const localVideoTrackRef = React.useRef<ICameraVideoTrack | null>(null);
  const [isMicOn, setIsMicOn] = React.useState(true);
  const [isCamOn, setIsCamOn] = React.useState(true);

  // 1. Logic Socket (Giữ nguyên)
  const connectCustomerSocket = React.useCallback((requestId: number) => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    const socket = io(getConsultCallSocketUrl(), {
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
      socket.emit("consult_call:join_customer", { requestId });
    });

    socket.on("disconnect", () => {
      setSocketConnected(false);
    });

    socket.on("consult_call:accepted", (payload: any) => {
      if (payload?.request) {
        setRequest(payload.request);
      }
      setCallStartedAt(Date.now());
      setSuccess("Chuyên viên đã sẵn sàng. Đang kết nối camera/mic...");
      setError(null);
    });

    socket.on("consult_call:rejected", (payload: ConsultCallRequest) => {
      setRequest(payload);
      setCallStartedAt(null);
      setError(
        payload?.REJECT_REASON ||
          "Chuyên viên hiện đang bận, vui lòng thử lại sau.",
      );
    });

    socket.on("consult_call:cancelled", (payload: ConsultCallRequest) => {
      setRequest(payload);
      setCallStartedAt(null);
    });

    socket.on("consult_call:ended", (payload: ConsultCallRequest) => {
      setRequest(payload);
      setCallStartedAt(null);
      setSuccess("Cuộc gọi đã kết thúc. Cảm ơn quý khách!");
    });
  }, []);

  React.useEffect(() => {
    return () => {
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, []);

  // 2. Logic khởi tạo Agora (Giữ nguyên)
  React.useEffect(() => {
    let isMounted = true;

    const startAgoraCall = async () => {
      if (request?.TRANG_THAI !== "ACCEPTED" || !request?.ROOM_CODE) return;

      try {
        const AgoraRTC = (await import("agora-rtc-sdk-ng")).default;
        const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
        clientRef.current = client;

        client.on("user-published", async (user, mediaType) => {
          await client.subscribe(user, mediaType);
          if (mediaType === "video") {
            user.videoTrack?.play("remote-video-container");
          }
          if (mediaType === "audio") {
            user.audioTrack?.play();
          }
        });

        const APP_ID = "8253c79f65a9446b969bb756893595ed";

        await client.join(APP_ID, request.ROOM_CODE, null, null);

        const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
        const videoTrack = await AgoraRTC.createCameraVideoTrack();

        if (!isMounted) {
          audioTrack.close();
          videoTrack.close();
          client.leave();
          return;
        }

        localAudioTrackRef.current = audioTrack;
        localVideoTrackRef.current = videoTrack;

        videoTrack.play("local-video-container");
        await client.publish([audioTrack, videoTrack]);

        setIsMicOn(true);
        setIsCamOn(true);
      } catch (err) {
        console.error("Lỗi kết nối Agora:", err);
        setError(
          "Không thể bật Camera/Mic. Vui lòng kiểm tra quyền truy cập trên trình duyệt.",
        );
      }
    };

    startAgoraCall();

    return () => {
      isMounted = false;
      localAudioTrackRef.current?.close();
      localVideoTrackRef.current?.close();
      clientRef.current?.leave();
    };
  }, [request?.TRANG_THAI, request?.ROOM_CODE]);

  // Điều khiển thiết bị (Giữ nguyên)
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

  const elapsedSeconds = React.useSyncExternalStore(
    React.useCallback(
      (onChange) => {
        if (!callStartedAt) return () => undefined;
        const timer = window.setInterval(onChange, 1000);
        return () => window.clearInterval(timer);
      },
      [callStartedAt],
    ),
    () =>
      callStartedAt
        ? Math.max(0, Math.floor((Date.now() - callStartedAt) / 1000))
        : 0,
    () => 0,
  );

  const elapsedText = React.useMemo(() => {
    const mins = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
    const secs = String(elapsedSeconds % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }, [elapsedSeconds]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.HO_TEN.trim() || !form.SO_DIEN_THOAI.trim()) {
      setError("Vui lòng nhập đầy đủ họ tên và số điện thoại.");
      return;
    }

    setSubmitting(true);

    try {
      const created = await taoYeuCauGoi({
        HO_TEN: form.HO_TEN.trim(),
        SO_DIEN_THOAI: onlyPhoneDigits(form.SO_DIEN_THOAI),
        NOI_DUNG: form.NOI_DUNG.trim() || undefined,
      });

      setRequest(created);
      connectCustomerSocket(created.ID);
      setSuccess(
        "Yêu cầu gọi tư vấn đã được gửi. Chuyên viên sẽ phản hồi trong giây lát.",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không gửi được yêu cầu gọi.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRefreshStatus() {
    if (!request?.ID) return;
    setLoading(true);
    setError(null);

    try {
      const latest = await layChiTietYeuCauGoi(request.ID);
      setRequest(latest);

      if (latest.TRANG_THAI === "ACCEPTED" && !callStartedAt) {
        setCallStartedAt(Date.now());
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không tải được trạng thái mới nhất.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelRequest() {
    if (!request?.ID) return;
    setCancelling(true);
    setError(null);

    try {
      const cancelled = await huyYeuCauGoi(request.ID, {
        REASON: "Khách chủ động huỷ yêu cầu gọi",
      });
      setRequest(cancelled);
      setSuccess("Bạn đã huỷ yêu cầu gọi tư vấn.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể huỷ yêu cầu.");
    } finally {
      setCancelling(false);
    }
  }

  function handleReset() {
    socketRef.current?.disconnect();
    socketRef.current = null;
    localAudioTrackRef.current?.close();
    localVideoTrackRef.current?.close();
    clientRef.current?.leave();

    setSocketConnected(false);
    setRequest(null);
    setCallStartedAt(null);
    setError(null);
    setSuccess(null);
    setForm(emptyForm);
  }

  const isWaiting =
    request && ["PENDING", "RINGING"].includes(request.TRANG_THAI);
  const isAccepted = request?.TRANG_THAI === "ACCEPTED";
  const isFinished =
    request && ["REJECTED", "CANCELLED", "ENDED"].includes(request.TRANG_THAI);

  return (
    <div className={styles.page}>
      {/* 1. GẮN BANNER LÊN ĐẦU */}
      <div className={styles.bannerWrap}>
        {/* Nhớ đảm bảo bạn có file spa-banner.jpg trong thư mục public nhé */}
        <Image
          src="/spa-banner.jpg"
          alt="Spa Consultant Banner"
          fill
          className={styles.bannerImg}
          priority
        />
      </div>

      <div className={styles.shell}>
        {/* 2. NÚT VỀ TRANG CHỦ */}
        <Link href="/" className={styles.backHomeBtn}>
          <Home size={20} /> Quay lại trang chủ
        </Link>

        <section className={styles.hero}>
          <div className={styles.heroBadge}>✨ Gặp gỡ chuyên gia Spa ✨</div>
          <h1 className={styles.heroTitle}>Tư Vấn Làm Đẹp Trực Tuyến</h1>
          <p className={styles.heroText}>
            Lắng nghe và giải đáp mọi thắc mắc về liệu trình chăm sóc sắc đẹp
            hoàn toàn miễn phí ngay trên màn hình của bạn.
          </p>
        </section>

        {error ? <div className={styles.alertError}>{error}</div> : null}
        {success ? <div className={styles.alertSuccess}>{success}</div> : null}

        {!request ? (
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <p className={styles.cardEyebrow}>Bước 1</p>
                <h2 className={styles.cardTitle}>Gửi thông tin liên hệ</h2>
              </div>
              <div className={styles.heroIconWrap}>
                <PhoneCall size={26} />
              </div>
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
              <label className={styles.field}>
                <span>Họ và tên của bạn *</span>
                <input
                  className={styles.input}
                  value={form.HO_TEN}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, HO_TEN: e.target.value }))
                  }
                  placeholder="Ví dụ: Nguyễn Thị Mai"
                />
              </label>

              <label className={styles.field}>
                <span>Số điện thoại *</span>
                <input
                  className={styles.input}
                  value={form.SO_DIEN_THOAI}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      SO_DIEN_THOAI: onlyPhoneDigits(e.target.value),
                    }))
                  }
                  placeholder="0909 123 456"
                />
              </label>

              <label className={`${styles.field} ${styles.fieldFull}`}>
                <span>Bạn muốn tư vấn về vấn đề gì?</span>
                <textarea
                  className={styles.textarea}
                  rows={4}
                  value={form.NOI_DUNG}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, NOI_DUNG: e.target.value }))
                  }
                  placeholder="Ví dụ: Tôi muốn được chuyên gia tư vấn liệu trình chăm sóc da mụn, da nhạy cảm..."
                />
              </label>

              <div className={styles.actions}>
                <button
                  className={styles.primaryButton}
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={20} className={styles.spin} /> Đang kết nối
                      chuyên viên...
                    </>
                  ) : (
                    <>
                      <PhoneCall size={20} /> Gọi chuyên gia ngay
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        ) : null}

        {request ? (
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <p className={styles.cardEyebrow}>
                  Mã phiếu: {request.MA_YEU_CAU}
                </p>
                <h2 className={styles.cardTitle}>Trạng thái cuộc gọi</h2>
              </div>
              <span
                className={`${styles.statusBadge} ${styles[`status${request.TRANG_THAI}`] || ""}`}
              >
                {getStatusText(request.TRANG_THAI)}
              </span>
            </div>

            {/* GIAO DIỆN KHI CUỘC GỌI BẮT ĐẦU */}
            {isAccepted ? (
              <div
                style={{
                  backgroundColor: "#fffafa",
                  padding: "16px",
                  borderRadius: "16px",
                  border: "2px solid #fbcfe8",
                  marginBottom: "24px",
                  boxShadow: "0 10px 25px rgba(219,39,119,0.1)",
                }}
              >
                {/* Khu vực hiển thị 2 Video: Admin và Khách */}
                <div
                  style={{
                    display: "flex",
                    gap: "16px",
                    height: "350px",
                    marginBottom: "16px",
                  }}
                >
                  {/* Khung video lớn: Màn hình của Chuyên viên */}
                  <div
                    id="remote-video-container"
                    style={{
                      flex: 1,
                      backgroundColor: "#fdf2f8",
                      borderRadius: "12px",
                      overflow: "hidden",
                      position: "relative",
                      border: "1px solid #f9a8d4",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        bottom: 12,
                        left: 12,
                        zIndex: 10,
                        background:
                          "rgba(219, 39, 119, 0.8)" /* Hồng trong suốt */,
                        padding: "6px 16px",
                        borderRadius: "20px",
                        fontSize: "13px",
                        color: "white",
                        fontFamily: "Times New Roman, serif",
                      }}
                    >
                      Chuyên gia Spa
                    </div>
                  </div>

                  {/* Khung video nhỏ: Màn hình của bản thân (Local) */}
                  <div
                    id="local-video-container"
                    style={{
                      width: "220px",
                      backgroundColor: "#fdf2f8",
                      borderRadius: "12px",
                      overflow: "hidden",
                      position: "relative",
                      border: "1px solid #f9a8d4",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        bottom: 12,
                        left: 12,
                        zIndex: 10,
                        background: "rgba(255, 255, 255, 0.8)",
                        padding: "6px 16px",
                        borderRadius: "20px",
                        fontSize: "13px",
                        color: "#db2777",
                        fontWeight: "bold",
                      }}
                    >
                      Bạn
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0 10px",
                  }}
                >
                  <div style={{ fontSize: "1.2rem", color: "#831843" }}>
                    Thời gian tư vấn: <strong>{elapsedText}</strong>
                  </div>

                  {/* BẢNG ĐIỀU KHIỂN MIC VÀ CAM CỦA KHÁCH */}
                  <div style={{ display: "flex", gap: "16px" }}>
                    <button
                      onClick={toggleMic}
                      style={{
                        padding: "14px",
                        borderRadius: "50%",
                        border: "none",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: isMicOn ? "#fbcfe8" : "#f43f5e",
                        color: isMicOn ? "#be185d" : "white",
                        boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
                      }}
                    >
                      {isMicOn ? <Mic size={24} /> : <MicOff size={24} />}
                    </button>

                    <button
                      onClick={toggleCam}
                      style={{
                        padding: "14px",
                        borderRadius: "50%",
                        border: "none",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: isCamOn ? "#fbcfe8" : "#f43f5e",
                        color: isCamOn ? "#be185d" : "white",
                        boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
                      }}
                    >
                      {isCamOn ? <Video size={24} /> : <VideoOff size={24} />}
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {isWaiting ? (
              <div className={styles.waitingPanel}>
                <div className={styles.waitingIconWrap}>
                  <Waves size={30} className={styles.spin} />
                </div>
                <div>
                  <h3 className={styles.waitingTitle}>
                    Đang tìm chuyên gia rảnh...
                  </h3>
                  <p className={styles.waitingText}>
                    Bạn vui lòng giữ trang này mở. Chúng tôi đang kết nối bạn
                    với chuyên viên chăm sóc sắc đẹp tốt nhất.
                  </p>
                </div>
              </div>
            ) : null}

            {isFinished ? (
              <div className={styles.finishedPanel}>
                <div className={styles.finishedIconWrap}>
                  {request.TRANG_THAI === "REJECTED" ? (
                    <PhoneOff size={30} />
                  ) : (
                    <CheckCircle2 size={30} />
                  )}
                </div>
                <div>
                  <h3 className={styles.finishedTitle}>
                    {getStatusText(request.TRANG_THAI)}
                  </h3>
                  <p className={styles.finishedText}>
                    {request.REJECT_REASON ||
                      request.END_REASON ||
                      "Cảm ơn bạn đã tin tưởng dịch vụ của chúng tôi."}
                  </p>
                </div>
              </div>
            ) : null}

            <div className={styles.actions}>
              {!isAccepted && !isFinished && (
                <button
                  className={styles.secondaryButton}
                  type="button"
                  onClick={handleRefreshStatus}
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 size={18} className={styles.spin} />
                  ) : (
                    <RefreshCcw size={18} />
                  )}{" "}
                  Làm mới
                </button>
              )}

              {isWaiting ? (
                <button
                  className={styles.ghostDangerButton}
                  type="button"
                  onClick={handleCancelRequest}
                  disabled={cancelling}
                >
                  {cancelling ? (
                    <Loader2 size={18} className={styles.spin} />
                  ) : (
                    <PhoneOff size={18} />
                  )}{" "}
                  Huỷ kết nối
                </button>
              ) : null}

              {isFinished ? (
                <button
                  className={styles.primaryButton}
                  type="button"
                  onClick={handleReset}
                >
                  Yêu cầu tư vấn mới
                </button>
              ) : null}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
