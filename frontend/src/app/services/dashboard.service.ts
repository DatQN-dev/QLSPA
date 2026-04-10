import { DashboardOverviewResponse } from "../types/dashboard";

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function fetchDashboardOverview(
  date: string,
  lowStockThreshold = 10,
  lowStockLimit = 6,
): Promise<DashboardOverviewResponse> {
  if (!API_URL) {
    throw new Error("Thiếu NEXT_PUBLIC_API_URL trong file .env.local");
  }

  const url = new URL("/dashboard/overview", API_URL);
  url.searchParams.set("date", date);
  url.searchParams.set("lowStockThreshold", String(lowStockThreshold));
  url.searchParams.set("lowStockLimit", String(lowStockLimit));

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Không thể tải dữ liệu dashboard");
  }

  return response.json();
}
