import axios from "axios";

export function getErrorMessage(e: unknown): string {
  if (axios.isAxiosError(e)) {
    const data = e.response?.data as unknown;

    // Nest ValidationPipe thường trả: { message: string[] | string, ... }
    if (data && typeof data === "object" && "message" in data) {
      const msg = (data as { message?: unknown }).message;
      let base = "";
      if (Array.isArray(msg)) base = msg.map(String).join("\n");
      else if (typeof msg === "string") base = msg;

      const details = (data as { details?: unknown }).details;
      if (Array.isArray(details) && details.length > 0) {
        const d = details.map(String).join("\n");
        return base ? `${base}\n${d}` : d;
      }
      if (base) return base;
    }

    return e.message || "Lỗi gọi API";
  }

  if (e instanceof Error) return e.message;
  return "Lỗi không xác định";
}
