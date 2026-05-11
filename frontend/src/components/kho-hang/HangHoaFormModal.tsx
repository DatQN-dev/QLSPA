"use client";

import * as React from "react";
import Image from "next/image";
import { ImageIcon, X } from "lucide-react";

import type { KhoHangHoa, NhaPhanPhoi } from "src/app/types/khoHangHoa";
import { LoaiHangHoa, type LoaiHangHoaType } from "src/app/types/khoHangHoa";
import {
  capNhatHangHoa,
  nhapKho,
  taoHangHoa,
} from "src/app/services/khoHangHoa.service";
import { getErrorMessage } from "src/app/lib/getErrorMessage";
import { getImageUrl, MAX_IMAGE_BYTES } from "./inventoryUtils";

type Mode = "create" | "edit";

type FormState = {
  TEN_HANG: string;
  LOAI_HANG: LoaiHangHoaType;
  DON_VI_TINH: string;
  SO_LUONG_TON: string;
  MUC_TOI_THIEU: string;
  GIA_NHAP: string;
  GIA_BAN: string;
  DANG_HOAT_DONG: boolean;
  NHA_PHAN_PHOI_ID: string;
  nhapThem_SL: string;
  nhapThem_GIA_NHAP: string;
  nhapThem_NPP: string;
  nhapThem_GHI_CHU: string;
};

const emptyForm = (): FormState => ({
  TEN_HANG: "",
  LOAI_HANG: LoaiHangHoa.TIEU_HAO,
  DON_VI_TINH: "cái",
  SO_LUONG_TON: "0",
  MUC_TOI_THIEU: "10",
  GIA_NHAP: "0",
  GIA_BAN: "0",
  DANG_HOAT_DONG: true,
  NHA_PHAN_PHOI_ID: "",
  nhapThem_SL: "",
  nhapThem_GIA_NHAP: "",
  nhapThem_NPP: "",
  nhapThem_GHI_CHU: "",
});

function itemToForm(item: KhoHangHoa): FormState {
  return {
    TEN_HANG: item.TEN_HANG || "",
    LOAI_HANG: item.LOAI_HANG,
    DON_VI_TINH: item.DON_VI_TINH || "",
    SO_LUONG_TON: String(item.SO_LUONG_TON ?? 0),
    MUC_TOI_THIEU: String(item.MUC_TOI_THIEU ?? 10),
    GIA_NHAP: String(item.GIA_NHAP ?? 0),
    GIA_BAN: item.GIA_BAN != null ? String(item.GIA_BAN) : "",
    DANG_HOAT_DONG: item.DANG_HOAT_DONG !== false,
    NHA_PHAN_PHOI_ID: item.NHA_PHAN_PHOI_ID ? String(item.NHA_PHAN_PHOI_ID) : "",
    nhapThem_SL: "",
    nhapThem_GIA_NHAP: String(item.GIA_NHAP ?? ""),
    nhapThem_NPP: item.NHA_PHAN_PHOI_ID ? String(item.NHA_PHAN_PHOI_ID) : "",
    nhapThem_GHI_CHU: "",
  };
}

function buildFormData(f: FormState, file: File | null): FormData {
  const fd = new FormData();
  fd.append("TEN_HANG", f.TEN_HANG.trim());
  fd.append("DON_VI_TINH", f.DON_VI_TINH.trim());
  fd.append("LOAI_HANG", String(f.LOAI_HANG));
  fd.append("SO_LUONG_TON", String(Number(f.SO_LUONG_TON) || 0));
  fd.append("MUC_TOI_THIEU", String(Number(f.MUC_TOI_THIEU) || 10));
  fd.append("GIA_NHAP", String(Number(f.GIA_NHAP) || 0));
  if (f.LOAI_HANG === LoaiHangHoa.TIEU_HAO) {
    fd.append("GIA_BAN", "");
  } else {
    fd.append("GIA_BAN", String(Number(f.GIA_BAN) || 0));
  }
  fd.append("DANG_HOAT_DONG", String(f.DANG_HOAT_DONG));
  if (f.NHA_PHAN_PHOI_ID) fd.append("NHA_PHAN_PHOI_ID", f.NHA_PHAN_PHOI_ID);
  if (file) fd.append("HINH_ANH", file);

  // Gửi kèm người thực hiện để backend ghi lịch sử tồn đầu kỳ (nếu có)
  try {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      const u = JSON.parse(userStr) as { HO_TEN?: string; TEN_DANG_NHAP?: string };
      const name = (u.HO_TEN || u.TEN_DANG_NHAP || "").trim();
      if (name) fd.append("NGUOI_THUC_HIEN", name);
    }
  } catch {
    /* ignore */
  }

  return fd;
}

const LOAI_OPTIONS: { value: LoaiHangHoaType; title: string; hint: string }[] = [
  {
    value: LoaiHangHoa.BAN_LE,
    title: "Bán lẻ",
    hint: "Bán cho khách, có giá bán",
  },
  {
    value: LoaiHangHoa.TIEU_HAO,
    title: "Tiêu hao",
    hint: "Vật tư nội bộ, không giá bán",
  },
  {
    value: LoaiHangHoa.CA_HAI,
    title: "Dùng chung",
    hint: "Vừa bán vừa dùng cho dịch vụ",
  },
];

type Props = {
  open: boolean;
  mode: Mode;
  item: KhoHangHoa | null;
  npps: NhaPhanPhoi[];
  onClose: () => void;
  onSaved: () => void;
};

export function HangHoaFormModal({ open, mode, item, npps, onClose, onSaved }: Props) {
  const [form, setForm] = React.useState<FormState>(emptyForm);
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setErr(null);
    setFile(null);
    if (mode === "edit" && item) {
      setForm(itemToForm(item));
      setPreview(getImageUrl(item.HINH_ANH));
    } else {
      setForm(emptyForm());
      setPreview(null);
    }
  }, [open, mode, item]);

  const showGiaBan = form.LOAI_HANG !== LoaiHangHoa.TIEU_HAO;
  const showImage = true;

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > MAX_IMAGE_BYTES) {
      setErr(`Ảnh tối đa ${MAX_IMAGE_BYTES / 1024 / 1024}MB`);
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setErr(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    if (!form.TEN_HANG.trim()) {
      setErr("Vui lòng nhập tên hàng hóa.");
      return;
    }
    if (!form.DON_VI_TINH.trim()) {
      setErr("Vui lòng nhập đơn vị tính.");
      return;
    }
    if (showGiaBan && (form.GIA_BAN === "" || Number(form.GIA_BAN) < 0)) {
      setErr("Vui lòng nhập giá bán hợp lệ.");
      return;
    }

    const nhapSl = Number(form.nhapThem_SL);
    if (mode === "edit" && form.nhapThem_SL.trim() !== "" && (!nhapSl || nhapSl <= 0)) {
      setErr("Số lượng nhập thêm phải lớn hơn 0 (hoặc để trống).");
      return;
    }

    setPending(true);
    try {
      const fd = buildFormData(form, file);

      if (mode === "create") {
        await taoHangHoa(fd);
      } else if (item?.ID) {
        await capNhatHangHoa(item.ID, fd);
        if (form.nhapThem_SL.trim() !== "" && nhapSl > 0) {
          let nguoiThucHien = "Admin";
          try {
            const userStr = localStorage.getItem("user");
            if (userStr) {
              const u = JSON.parse(userStr) as { HO_TEN?: string; TEN_DANG_NHAP?: string };
              nguoiThucHien = u.HO_TEN || u.TEN_DANG_NHAP || "Admin";
            }
          } catch {
            /* ignore */
          }
          await nhapKho({
            HANG_HOA_ID: item.ID,
            SO_LUONG: nhapSl,
            GIA_NHAP: form.nhapThem_GIA_NHAP ? Number(form.nhapThem_GIA_NHAP) : undefined,
            GHI_CHU: form.nhapThem_GHI_CHU.trim() || undefined,
            NGUOI_THUC_HIEN: nguoiThucHien,
            NHA_PHAN_PHOI_ID: form.nhapThem_NPP ? Number(form.nhapThem_NPP) : undefined,
          });
        }
      }

      onSaved();
      onClose();
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setPending(false);
    }
  }

  if (!open) return null;

  const inputCls =
    "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onMouseDown={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[min(92vh,900px)] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-900/10">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              {mode === "create" ? "Thêm hàng hóa" : "Cập nhật hàng hóa"}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {mode === "edit" && item?.MA_HANG ? `Mã: ${item.MA_HANG}` : "Điền thông tin và lưu vào kho."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 px-5 py-5">
          {err && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 whitespace-pre-line">
              {err}
            </div>
          )}

          <div>
            <label className="text-sm font-medium text-slate-700">
              Tên hàng hóa <span className="text-red-500">*</span>
            </label>
            <input
              required
              className={inputCls}
              value={form.TEN_HANG}
              onChange={(e) => setForm({ ...form, TEN_HANG: e.target.value })}
              placeholder="Ví dụ: Kem dưỡng, tinh dầu..."
            />
          </div>

          <div>
            <span className="text-sm font-medium text-slate-700">
              Loại hàng <span className="text-red-500">*</span>
            </span>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {LOAI_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer flex-col rounded-xl border-2 p-3 transition ${
                    form.LOAI_HANG === opt.value
                      ? "border-teal-500 bg-teal-50/60 ring-1 ring-teal-500/20"
                      : "border-slate-200 hover:border-slate-300 bg-slate-50/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="loai_hang"
                    className="sr-only"
                    checked={form.LOAI_HANG === opt.value}
                    onChange={() => setForm({ ...form, LOAI_HANG: opt.value })}
                  />
                  <span className="text-sm font-semibold text-slate-900">{opt.title}</span>
                  <span className="mt-0.5 text-xs text-slate-500 leading-snug">{opt.hint}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-700">
                Đơn vị tính <span className="text-red-500">*</span>
              </label>
              <input
                required
                className={inputCls}
                value={form.DON_VI_TINH}
                onChange={(e) => setForm({ ...form, DON_VI_TINH: e.target.value })}
                placeholder="chai, gói, ml..."
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Tồn kho hiện tại</label>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.SO_LUONG_TON}
                onChange={(e) => setForm({ ...form, SO_LUONG_TON: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Mức tối thiểu (cảnh báo)</label>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.MUC_TOI_THIEU}
                onChange={(e) => setForm({ ...form, MUC_TOI_THIEU: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Giá nhập (VNĐ)</label>
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.GIA_NHAP}
                onChange={(e) => setForm({ ...form, GIA_NHAP: e.target.value })}
              />
            </div>
          </div>

          {showGiaBan && (
            <div>
              <label className="text-sm font-medium text-slate-700">
                Giá bán (VNĐ) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={0}
                required
                className={inputCls}
                value={form.GIA_BAN}
                onChange={(e) => setForm({ ...form, GIA_BAN: e.target.value })}
              />
            </div>
          )}

          <div>
            <label className="text-sm font-medium text-slate-700">Nhà phân phối (tuỳ chọn)</label>
            <select
              className={inputCls}
              value={form.NHA_PHAN_PHOI_ID}
              onChange={(e) => setForm({ ...form, NHA_PHAN_PHOI_ID: e.target.value })}
            >
              <option value="">— Không chọn —</option>
              {npps.map((n) => (
                <option key={n.ID} value={n.ID}>
                  {n.TEN_NHA_PHAN_PHOI}
                </option>
              ))}
            </select>
          </div>

          {showImage && (
            <div>
              <label className="text-sm font-medium text-slate-700">Hình ảnh</label>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-dashed border-slate-200 bg-slate-50">
                  {preview ? (
                    <Image src={preview} alt="" fill className="object-cover" unoptimized={preview.startsWith("blob:")} />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <ImageIcon className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={onFileChange}
                  className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-teal-800 hover:file:bg-teal-100"
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">PNG, JPG — tối đa 5MB</p>
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.DANG_HOAT_DONG}
              onChange={(e) => setForm({ ...form, DANG_HOAT_DONG: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            Đang hoạt động
          </label>

          {mode === "edit" && item?.ID && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Nhập thêm kho</h3>
              <p className="mt-1 text-xs text-slate-500">
                Tạo phiếu nhập (lịch sử). Để trống nếu chỉ cập nhật thông tin ở trên.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-slate-600">Số lượng nhập thêm</label>
                  <input
                    type="number"
                    min={1}
                    className={inputCls}
                    value={form.nhapThem_SL}
                    onChange={(e) => setForm({ ...form, nhapThem_SL: e.target.value })}
                    placeholder="Để trống nếu không nhập"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">Giá nhập (cập nhật giá vốn)</label>
                  <input
                    type="number"
                    min={0}
                    className={inputCls}
                    value={form.nhapThem_GIA_NHAP}
                    onChange={(e) => setForm({ ...form, nhapThem_GIA_NHAP: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">Nguồn (NPP)</label>
                  <select
                    className={inputCls}
                    value={form.nhapThem_NPP}
                    onChange={(e) => setForm({ ...form, nhapThem_NPP: e.target.value })}
                  >
                    <option value="">—</option>
                    {npps.map((n) => (
                      <option key={n.ID} value={n.ID}>
                        {n.TEN_NHA_PHAN_PHOI}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-slate-600">Ghi chú</label>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={form.nhapThem_GHI_CHU}
                    onChange={(e) => setForm({ ...form, nhapThem_GHI_CHU: e.target.value })}
                    placeholder="Lô hàng, hạn dùng..."
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Huỷ
            </button>
            <button
              type="submit"
              disabled={pending}
              className="rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-teal-600/25 transition hover:from-teal-500 hover:to-emerald-500 disabled:opacity-60"
            >
              {pending ? "Đang lưu…" : "Lưu"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
