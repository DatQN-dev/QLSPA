"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "http://localhost:3000";

type AppointmentDraft = {
  CHU_DE?: string;
  DICH_VU_ID?: string;
  SO_DIEN_THOAI?: string;
  EMAIL?: string;
  GIO_BAT_DAU?: string;
  GIO_KET_THUC?: string;
  GHI_CHU?: string;
};

export default function ThongTinKhachHangPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<AppointmentDraft | null>(null);

  const [form, setForm] = useState({
    HO_TEN: "",
    SO_DIEN_THOAI: "",
    EMAIL: "",
    DIA_CHI: "",
    GHI_CHU: "",
  });

  useEffect(() => {
    const rawDraft = sessionStorage.getItem("APPOINTMENT_DRAFT");

    if (!rawDraft) {
      alert("Vui lòng bắt đầu từ form đặt lịch.");
      router.push("/");
      return;
    }

    try {
      const parsedDraft: AppointmentDraft = JSON.parse(rawDraft);
      setDraft(parsedDraft);

      setForm((prev) => ({
        ...prev,
        SO_DIEN_THOAI: parsedDraft.SO_DIEN_THOAI || "",
        EMAIL: parsedDraft.EMAIL || "",
        GHI_CHU: parsedDraft.GHI_CHU || "",
      }));
    } catch (error) {
      console.error("Lỗi đọc APPOINTMENT_DRAFT:", error);
      alert("Dữ liệu đặt lịch tạm thời không hợp lệ.");
      router.push("/");
    }
  }, [router]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.HO_TEN.trim()) {
      alert("Vui lòng nhập họ tên.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        HO_TEN: form.HO_TEN.trim(),
        SO_DIEN_THOAI: form.SO_DIEN_THOAI.trim() || null,
        EMAIL: form.EMAIL.trim() || null,
        DIA_CHI: form.DIA_CHI.trim() || null,
        GHI_CHU: form.GHI_CHU.trim() || null,
      };

      const res = await fetch(`${API_URL}/khach-hang`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (!res.ok) {
        const message =
          result?.message ||
          result?.error ||
          "Không thể lưu thông tin khách hàng.";
        throw new Error(message);
      }

      sessionStorage.setItem("KHACH_HANG_ID", String(result.ID));
      sessionStorage.setItem("KHACH_HANG_INFO", JSON.stringify(result));

      alert("Cập nhật thành công");
      router.push("/dat-lich/tao-lich");
    } catch (error: any) {
      console.error(error);
      alert(error.message || "Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Nhập thông tin khách hàng</h1>
        <p style={styles.desc}>
          Vui lòng bổ sung thông tin để tiếp tục đặt lịch.
        </p>

        {draft && (
          <div style={styles.draftBox}>
            <div style={styles.draftTitle}>Thông tin bạn đã chọn trước đó</div>
            <div style={styles.draftItem}>
              <strong>Chủ đề:</strong> {draft.CHU_DE || "Chưa có"}
            </div>
            <div style={styles.draftItem}>
              <strong>Dịch vụ ID:</strong> {draft.DICH_VU_ID || "Chưa có"}
            </div>
            <div style={styles.draftItem}>
              <strong>Giờ bắt đầu:</strong> {draft.GIO_BAT_DAU || "Chưa có"}
            </div>
            <div style={styles.draftItem}>
              <strong>Giờ kết thúc:</strong> {draft.GIO_KET_THUC || "Chưa có"}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <input
            type="text"
            name="HO_TEN"
            placeholder="Họ và tên"
            value={form.HO_TEN}
            onChange={handleChange}
            style={styles.input}
            required
          />

          <input
            type="tel"
            name="SO_DIEN_THOAI"
            placeholder="Số điện thoại"
            value={form.SO_DIEN_THOAI}
            onChange={handleChange}
            style={styles.input}
          />

          <input
            type="email"
            name="EMAIL"
            placeholder="Email"
            value={form.EMAIL}
            onChange={handleChange}
            style={styles.input}
          />

          <input
            type="text"
            name="DIA_CHI"
            placeholder="Địa chỉ"
            value={form.DIA_CHI}
            onChange={handleChange}
            style={styles.input}
          />

          <textarea
            name="GHI_CHU"
            placeholder="Ghi chú thêm"
            value={form.GHI_CHU}
            onChange={handleChange}
            rows={4}
            style={styles.textarea}
          />

          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? "Đang lưu..." : "Lưu thông tin"}
          </button>
        </form>
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#f7f7f7",
    padding: "40px 16px",
  },
  card: {
    maxWidth: "700px",
    margin: "0 auto",
    background: "#fff",
    borderRadius: "16px",
    padding: "24px",
    boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
  },
  title: {
    fontSize: "32px",
    fontWeight: 700,
    marginBottom: "8px",
  },
  desc: {
    color: "#666",
    marginBottom: "20px",
  },
  draftBox: {
    background: "#faf5f7",
    border: "1px solid #f3dbe3",
    borderRadius: "12px",
    padding: "16px",
    marginBottom: "20px",
  },
  draftTitle: {
    fontWeight: 700,
    marginBottom: "10px",
  },
  draftItem: {
    marginBottom: "6px",
    color: "#444",
  },
  form: {
    display: "grid",
    gap: "14px",
  },
  input: {
    width: "100%",
    padding: "14px 16px",
    borderRadius: "10px",
    border: "1px solid #ddd",
    outline: "none",
    fontSize: "15px",
  },
  textarea: {
    width: "100%",
    padding: "14px 16px",
    borderRadius: "10px",
    border: "1px solid #ddd",
    outline: "none",
    fontSize: "15px",
    resize: "vertical",
  },
  button: {
    background: "#ff4f87",
    color: "#fff",
    border: "none",
    borderRadius: "10px",
    padding: "14px 18px",
    fontSize: "16px",
    fontWeight: 700,
    cursor: "pointer",
  },
};
