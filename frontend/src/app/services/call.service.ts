export type ConsultCallStatus =
  | "PENDING"
  | "RINGING"
  | "ACCEPTED"
  | "REJECTED"
  | "CANCELLED"
  | "ENDED";

export type ConsultCallProvider = "AGORA";

export type ConsultCallRequest = {
  ID: number;
  MA_YEU_CAU: string;
  KHACH_HANG_ID?: number | null;
  HO_TEN: string;
  SO_DIEN_THOAI: string;
  NOI_DUNG?: string | null;
  TRANG_THAI: ConsultCallStatus;
  ADMIN_ID?: number | null;
  ROOM_CODE?: string | null;
  PROVIDER?: ConsultCallProvider | null;
  RINGING_AT?: string | null;
  ACCEPTED_AT?: string | null;
  REJECTED_AT?: string | null;
  CANCELLED_AT?: string | null;
  ENDED_AT?: string | null;
  REJECT_REASON?: string | null;
  END_REASON?: string | null;
  CREATED_AT?: string;
  UPDATED_AT?: string;
};

export type PagingResponse<T> = {
  data: T[];
  pagination?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  };
};

export type CreateConsultCallPayload = {
  HO_TEN: string;
  SO_DIEN_THOAI: string;
  NOI_DUNG?: string;
  KHACH_HANG_ID?: number | null;
};

export type AcceptConsultCallPayload = {
  PROVIDER?: ConsultCallProvider;
  ADMIN_ID?: number;
};

export type RejectConsultCallPayload = {
  REASON?: string;
  ADMIN_ID?: number;
};

export type EndConsultCallPayload = {
  REASON?: string;
  ADMIN_ID?: number;
};

export type CancelConsultCallPayload = {
  REASON?: string;
};

export type AcceptConsultCallResponse = {
  request: ConsultCallRequest;
  roomCode: string | null;
  provider: ConsultCallProvider | null;
  rtcToken: string | null;
};

function normalizeBaseUrl(value?: string | null) {
  if (!value) return "";
  return value.replace(/\/$/, "");
}

function getApiBaseUrl() {
  return normalizeBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL);
}

function buildApiUrl(path: string) {
  const baseUrl = getApiBaseUrl();
  return `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

export function getConsultCallSocketUrl() {
  const explicitSocket = normalizeBaseUrl(process.env.NEXT_PUBLIC_SOCKET_URL);
  const apiBase = getApiBaseUrl();

  if (explicitSocket) return `${explicitSocket}/consult-call`;
  if (apiBase) return `${apiBase}/consult-call`;
  if (typeof window !== "undefined") {
    return `${window.location.origin}/consult-call`;
  }

  return "/consult-call";
}

// =========================================================================
// SỬA CHUẨN: Tự động lấy Token từ localStorage và gắn vào mọi request
// =========================================================================
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // Lấy token (kiểm tra typeof window để tránh lỗi khi Next.js render trên server)
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const response = await fetch(buildApiUrl(path), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      // Nếu có token thì tự động nội suy vào header Authorization
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.text().catch(() => "");

  if (!response.ok) {
    const message =
      (typeof data === "object" && data && "message" in data
        ? (data as any).message
        : null) ||
      (typeof data === "string" ? data : null) ||
      `Request failed with status ${response.status}`;

    throw new Error(
      Array.isArray(message) ? message.join(", ") : String(message),
    );
  }

  return data as T;
}

export async function taoYeuCauGoi(payload: CreateConsultCallPayload) {
  return await request<ConsultCallRequest>("/consult-calls", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function layChiTietYeuCauGoi(id: number) {
  return await request<ConsultCallRequest>(`/consult-calls/${id}`);
}

export async function huyYeuCauGoi(
  id: number,
  payload?: CancelConsultCallPayload,
) {
  return await request<ConsultCallRequest>(`/consult-calls/${id}/cancel`, {
    method: "POST",
    body: JSON.stringify(payload ?? {}),
  });
}

export async function layDanhSachYeuCauGoi(params?: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const searchParams = new URLSearchParams();

  if (params?.status) searchParams.set("status", params.status);
  if (params?.search) searchParams.set("search", params.search);
  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));

  const query = searchParams.toString();
  return await request<PagingResponse<ConsultCallRequest>>(
    `/admin/consult-calls${query ? `?${query}` : ""}`,
  );
}

export async function chapNhanYeuCauGoi(
  id: number,
  payload?: AcceptConsultCallPayload,
) {
  return await request<AcceptConsultCallResponse>(
    `/admin/consult-calls/${id}/accept`,
    {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    },
  );
}

export async function tuChoiYeuCauGoi(
  id: number,
  payload?: RejectConsultCallPayload,
) {
  return await request<ConsultCallRequest>(
    `/admin/consult-calls/${id}/reject`,
    {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    },
  );
}

export async function ketThucCuocGoi(
  id: number,
  payload?: EndConsultCallPayload,
) {
  return await request<ConsultCallRequest>(`/admin/consult-calls/${id}/end`, {
    method: "POST",
    body: JSON.stringify(payload ?? {}),
  });
}
