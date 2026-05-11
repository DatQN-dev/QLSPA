import type { LoaiHangHoaType } from "src/app/types/khoHangHoa";
import { LoaiHangHoa } from "src/app/types/khoHangHoa";

const STYLES: Record<LoaiHangHoaType, string> = {
  [LoaiHangHoa.BAN_LE]:
    "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-200",
  [LoaiHangHoa.TIEU_HAO]:
    "bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-200",
  [LoaiHangHoa.CA_HAI]:
    "bg-violet-50 text-violet-800 ring-1 ring-inset ring-violet-200",
};

const LABELS: Record<LoaiHangHoaType, string> = {
  [LoaiHangHoa.BAN_LE]: "Bán lẻ",
  [LoaiHangHoa.TIEU_HAO]: "Tiêu hao",
  [LoaiHangHoa.CA_HAI]: "Dùng chung",
};

export function loaiHangLabel(loai: LoaiHangHoaType): string {
  return LABELS[loai] ?? "—";
}

export function LoaiHangBadge({ loai }: { loai: LoaiHangHoaType }) {
  const cls = STYLES[loai] ?? "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200";
  const label = LABELS[loai] ?? "—";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {label}
    </span>
  );
}
