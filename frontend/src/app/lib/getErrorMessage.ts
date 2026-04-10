import axios from "axios";

export function getErrorMessage(e: unknown): string {
  if (axios.isAxiosError(e)) {
    const data = e.response?.data as unknown;

    // Nest ValidationPipe thường trả: { message: string[] | string, ... }
    if (data && typeof data === "object" && "message" in data) {
      const msg = (data as { message?: unknown }).message;
      if (Array.isArray(msg)) return msg.map(String).join("\n");
      if (typeof msg === "string") return msg;
    }

    return e.message || "Lỗi gọi API";
  }

  if (e instanceof Error) return e.message;
  return "Lỗi không xác định";
}
