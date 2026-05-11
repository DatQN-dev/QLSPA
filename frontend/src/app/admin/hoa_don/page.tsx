"use client";

import * as React from "react";
import styles from "./hoa-don.module.css";
import { RotateCcw, Pencil, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";

import type { HoaDon } from "src/app/types/hoaDon";
import {
  capNhatHoaDon,
  layDanhSachHoaDon,
  taoHoaDon,
  xoaHoaDon,
} from "src/app/services/hoaDon.service";

import { layDanhSachLichHen } from "src/app/services/lichHen.service";
import {
  layDanhSachKhuyenMai,
  layKhuyenMaiHopLe,
} from "src/app/services/khuyenMai.service";
import { layDanhSachHangHoa } from "src/app/services/khoHangHoa.service";

type LichHenOption = {
  ID: number;
  MA_LICH_HEN?: string;
  TEN_KHACH_HANG?: string;
  SO_DIEN_THOAI?: string;
  TRANG_THAI?: string;

  KHACH_HANG?: {
    HO_TEN?: string;
    SO_DIEN_THOAI?: string;
  };
  khachHang?: {
    ho_ten?: string;
    so_dien_thoai?: string;
  };

  DICH_VU_ID?: number;
  GIA_DICH_VU?: number | string;
  TIEN_DICH_VU?: number | string;
  GIA?: number | string;

  DICH_VU?: {
    ID?: number;
    TEN_DICH_VU?: string;
    GIA_DICH_VU?: number | string;
    GIA?: number | string;
    GIA_BAN?: number | string;
    DON_GIA?: number | string;
  };

  dichVu?: {
    id?: number;
    ten_dich_vu?: string;
    gia_dich_vu?: number | string;
    gia?: number | string;
    gia_ban?: number | string;
    don_gia?: number | string;
  };
};

type KhuyenMaiOption = {
  ID: number;
  MA_KHUYEN_MAI: string;
  TEN_KHUYEN_MAI: string;
  GIA_TRI_GIAM: number | string;
  TRANG_THAI?: boolean;
};

type SanPhamOption = {
  ID: number;
  MA_HANG: string;
  TEN_HANG: string;
  GIA_BAN: number | string;
  SO_LUONG_TON: number;
  DANG_HOAT_DONG?: boolean;
};

type HoaDonSanPhamFormItem = {
  SAN_PHAM_ID: number;
  TEN_SAN_PHAM: string;
  MA_SAN_PHAM: string;
  DON_GIA: number;
  SO_LUONG: number | string;
  THANH_TIEN: number;
  SO_LUONG_TON: number;
};

type PhuongThucThanhToanUI = "Tiền mặt" | "Chuyển khoản" | "Thẻ" | "";
type TrangThaiThanhToanUI = "Chưa thanh toán" | "Đã thanh toán" | "Đã hủy" | "";

type FormState = {
  ID?: number;
  MA_HOA_DON: string;
  LICH_HEN_ID: string;
  KHUYEN_MAI_ID: string;
  TIEN_DICH_VU: string;
  PHUONG_THUC_THANH_TOAN: PhuongThucThanhToanUI;
  TRANG_THAI_THANH_TOAN: TrangThaiThanhToanUI;
  NGAY_THANH_TOAN: string;
  GHI_CHU: string;
  DANH_SACH_SAN_PHAM: HoaDonSanPhamFormItem[];
  TIEN_COC: string;
};

const emptyForm: FormState = {
  MA_HOA_DON: "",
  LICH_HEN_ID: "",
  KHUYEN_MAI_ID: "",
  TIEN_DICH_VU: "",
  PHUONG_THUC_THANH_TOAN: "Tiền mặt",
  TRANG_THAI_THANH_TOAN: "Chưa thanh toán",
  NGAY_THANH_TOAN: "",
  GHI_CHU: "",
  DANH_SACH_SAN_PHAM: [],
  TIEN_COC: "0",
};

function extractArray<T = any>(response: any): T[] {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  return [];
}

function extractMeta(response: any) {
  return (
    response?.meta ??
    response?.data?.meta ??
    response?.data?.data?.meta ??
    response?.data?.pagination ??
    {}
  );
}

function formatDateInput(value?: string | Date | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

function formatMoney(value?: number | string | null) {
  if (value === null || value === undefined || value === "") return "0 VNĐ";
  const num = Number(value);
  if (Number.isNaN(num)) return `${value}`;
  return `${num.toLocaleString("vi-VN")} VNĐ`;
}

function toNumberOrUndefined(value: string) {
  const v = value.trim();
  if (!v) return undefined;
  const n = Number(v);
  return Number.isNaN(n) ? undefined : n;
}

function onlyDigits(value: string) {
  return value.replace(/[^\d]/g, "");
}

function tinhTongTienSanPham(items: HoaDonSanPhamFormItem[]) {
  return items.reduce((sum, item) => sum + Number(item.THANH_TIEN || 0), 0);
}

function tinhGiamGiaKhuyenMai(
  khuyenMaiId: string,
  dsKhuyenMai: KhuyenMaiOption[],
  tongTien: number,
) {
  if (!khuyenMaiId) return 0;
  const km = dsKhuyenMai.find((x) => String(x.ID) === String(khuyenMaiId));
  if (!km) return 0;
  const percent = Number(km.GIA_TRI_GIAM || 0);
  if (Number.isNaN(percent) || percent <= 0) return 0;
  return (tongTien * percent) / 100;
}

function getTienDichVuFromLichHen(lichHen?: LichHenOption | null) {
  if (!lichHen) return 0;

  const raw =
    lichHen.TIEN_DICH_VU ??
    lichHen.GIA_DICH_VU ??
    lichHen.GIA ??
    lichHen.DICH_VU?.GIA_DICH_VU ??
    lichHen.DICH_VU?.GIA ??
    lichHen.DICH_VU?.GIA_BAN ??
    lichHen.DICH_VU?.DON_GIA ??
    lichHen.dichVu?.gia_dich_vu ??
    lichHen.dichVu?.gia ??
    lichHen.dichVu?.gia_ban ??
    lichHen.dichVu?.don_gia ??
    0;

  const n = Number(raw);
  return Number.isNaN(n) ? 0 : n;
}

function getLichHenDisplay(lh?: LichHenOption | null) {
  if (!lh) return "—";
  const ten =
    lh.TEN_KHACH_HANG ||
    lh.KHACH_HANG?.HO_TEN ||
    lh.khachHang?.ho_ten ||
    "Khách ẩn danh";
  const sdt =
    lh.SO_DIEN_THOAI ||
    lh.KHACH_HANG?.SO_DIEN_THOAI ||
    lh.khachHang?.so_dien_thoai ||
    "Chưa có SĐT";
  return `${ten} - ${sdt}`;
}

function taoMaHoaDonTiepTheo(dsHoaDon: HoaDon[]) {
  if (!dsHoaDon || dsHoaDon.length === 0) return "HD01";

  const maxSo = dsHoaDon.reduce((max, item) => {
    const ma = String(item.MA_HOA_DON ?? "")
      .trim()
      .toUpperCase();

    const match = ma.match(/^HD(\d+)$/);
    const so = match ? parseInt(match[1], 10) : 0;

    return so > max ? so : max;
  }, 0);

  return `HD${String(maxSo + 1).padStart(2, "0")}`;
}

function paymentMethodToText(v?: string | null): PhuongThucThanhToanUI {
  switch (v) {
    case "TIEN_MAT":
    case "Tiền mặt":
      return "Tiền mặt";
    case "CHUYEN_KHOAN":
    case "Chuyển khoản":
      return "Chuyển khoản";
    case "THE":
    case "Thẻ":
      return "Thẻ";
    default:
      return "";
  }
}

function paymentMethodToApi(v?: string | null) {
  switch (v) {
    case "Tiền mặt":
      return "TIEN_MAT";
    case "Chuyển khoản":
      return "CHUYEN_KHOAN";
    case "Thẻ":
      return "THE";
    default:
      return undefined;
  }
}

function paymentMethodDisplay(v?: string | null) {
  return paymentMethodToText(v) || "Chưa cập nhật";
}

function paymentStatusToText(v?: string | null): TrangThaiThanhToanUI {
  switch (v) {
    case "CHUA_THANH_TOAN":
    case "Chưa thanh toán":
      return "Chưa thanh toán";
    case "DA_THANH_TOAN":
    case "Đã thanh toán":
      return "Đã thanh toán";
    case "DA_HUY":
    case "Đã hủy":
      return "Đã hủy";
    default:
      return "";
  }
}

function paymentStatusToApi(v?: string | null) {
  switch (v) {
    case "Chưa thanh toán":
      return "CHUA_THANH_TOAN";
    case "Đã thanh toán":
      return "DA_THANH_TOAN";
    case "Đã hủy":
      return "DA_HUY";
    default:
      return undefined;
  }
}

function paymentStatusDisplay(v?: string | null) {
  return paymentStatusToText(v) || "Chưa cập nhật";
}

export default function PageHoaDon() {
  const searchParams = useSearchParams();
  const LIMIT = 5;

  const [ds, setDs] = React.useState<HoaDon[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [mutating, setMutating] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);
  const [toastErr, setToastErr] = React.useState<string | null>(null);

  const [q, setQ] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [totalItems, setTotalItems] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);

  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [mode, setMode] = React.useState<"create" | "edit">("create");
  const [form, setForm] = React.useState<FormState>(emptyForm);

  const [dsLichHen, setDsLichHen] = React.useState<LichHenOption[]>([]);
  const [dsKhuyenMai, setDsKhuyenMai] = React.useState<KhuyenMaiOption[]>([]);
  const [dsSanPham, setDsSanPham] = React.useState<SanPhamOption[]>([]);

  const [showProductModal, setShowProductModal] = React.useState(false);
  const [selectedSanPhamId, setSelectedSanPhamId] = React.useState("");
  const [selectedSoLuong, setSelectedSoLuong] = React.useState("1");

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<HoaDon | null>(null);

  const toastedVipRef = React.useRef<string | null>(null);

  const successTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const showSuccess = React.useCallback((message: string) => {
    setErr(null);
    setToastErr(null);
    setSuccessMsg(message);

    if (successTimeoutRef.current) {
      clearTimeout(successTimeoutRef.current);
    }

    successTimeoutRef.current = setTimeout(() => {
      setSuccessMsg(null);
    }, 4000);
  }, []);

  const showError = React.useCallback((message: string) => {
    setSuccessMsg(null);
    setToastErr(message);

    setTimeout(() => {
      setToastErr(null);
    }, 5000);
  }, []);

  React.useEffect(() => {
    return () => {
      if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
    };
  }, []);

  // --- LOGIC TÍNH TOÁN ---
  const tienDichVu = Number(form.TIEN_DICH_VU || 0);
  const tienSanPham = React.useMemo(
    () => tinhTongTienSanPham(form.DANH_SACH_SAN_PHAM),
    [form.DANH_SACH_SAN_PHAM],
  );
  const tongTien = tienDichVu + tienSanPham;
  const tongGiamGia = React.useMemo(
    () => tinhGiamGiaKhuyenMai(form.KHUYEN_MAI_ID, dsKhuyenMai, tongTien),
    [form.KHUYEN_MAI_ID, dsKhuyenMai, tongTien],
  );

  const tienDaCoc = Number(form.TIEN_COC || 0);
  const thanhTien = Math.max(tongTien - tongGiamGia - tienDaCoc, 0);

  // --- BỔ SUNG EFFECT: TỰ ĐỘNG TẢI KHUYẾN MÃI VIP DỰA VÀO KHÁCH HÀNG ---
  React.useEffect(() => {
    async function loadKhuyenMaiVIP() {
      if (!isModalOpen || !form.LICH_HEN_ID || dsLichHen.length === 0) return;

      const lichHen = dsLichHen.find(
        (lh) => String(lh.ID) === String(form.LICH_HEN_ID),
      );
      const khachHangId =
        (lichHen as any)?.KHACH_HANG_ID || (lichHen as any)?.khachHang?.id;

      if (khachHangId) {
        try {
          const res = await layKhuyenMaiHopLe(khachHangId);
          setDsKhuyenMai(res.data || []);

          if (
            res.soLanDaDi >= 5 &&
            mode === "create" &&
            toastedVipRef.current !== String(form.LICH_HEN_ID)
          ) {
            showSuccess(
              `🌟 Khách VIP (${res.soLanDaDi} lần sử dụng)! Đã mở khóa ưu đãi thân thiết.`,
            );
            toastedVipRef.current = String(form.LICH_HEN_ID);
          }
        } catch (error) {
          console.error("Lỗi lấy khuyến mãi VIP:", error);
        }
      }
    }

    loadKhuyenMaiVIP();
  }, [form.LICH_HEN_ID, isModalOpen, dsLichHen, mode, showSuccess]);

  // --- BỔ SUNG EFFECT: TỰ ĐỘNG ĐIỀN NGÀY THANH TOÁN KHI CÓ LỊCH HẸN ---
  React.useEffect(() => {
    if (
      mode === "create" &&
      form.LICH_HEN_ID &&
      isModalOpen &&
      dsLichHen.length > 0 &&
      !form.NGAY_THANH_TOAN
    ) {
      const lichHen = dsLichHen.find(
        (lh) => String(lh.ID) === String(form.LICH_HEN_ID),
      );

      if (lichHen) {
        const thongTin = lichHen as any;
        const ngayHenRaw =
          thongTin?.NGAY_HEN ||
          thongTin?.ngay_hen ||
          thongTin?.THOI_GIAN ||
          thongTin?.thoi_gian ||
          thongTin?.CREATED_AT ||
          thongTin?.createdAt;

        let ngayThanhToanMoi = "";

        if (ngayHenRaw) {
          if (typeof ngayHenRaw === "string" && ngayHenRaw.includes("/")) {
            const datePart = ngayHenRaw.split(" ")[0];
            const parts = datePart.split("/");
            if (parts.length === 3) {
              ngayThanhToanMoi = `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
            }
          } else {
            ngayThanhToanMoi = formatDateInput(ngayHenRaw);
          }
        }

        if (!ngayThanhToanMoi) {
          ngayThanhToanMoi = new Date().toISOString().split("T")[0];
        }

        setForm((prev) => ({ ...prev, NGAY_THANH_TOAN: ngayThanhToanMoi }));
      }
    }
  }, [form.LICH_HEN_ID, isModalOpen, dsLichHen, form.NGAY_THANH_TOAN, mode]);

  // --- NHẬN DATA TỪ TRANG LỊCH HẸN TRUYỀN SANG ---
  React.useEffect(() => {
    const lichHenId = searchParams.get("lichHenId");
    const tienCocParam = searchParams.get("tienCoc");
    const giaDichVuParam = searchParams.get("giaDichVu");

    if (lichHenId) {
      setMode("create");
      setForm((prev) => ({
        ...prev,
        LICH_HEN_ID: lichHenId,
        TIEN_COC: tienCocParam || "0",
        TIEN_DICH_VU: giaDichVuParam || prev.TIEN_DICH_VU,
      }));
      setIsModalOpen(true);

      const url = new URL(window.location.href);
      url.searchParams.delete("lichHenId");
      url.searchParams.delete("tienCoc");
      url.searchParams.delete("giaDichVu");
      window.history.replaceState({}, "", url.toString());
    }
  }, [searchParams]);

  const fetchData = React.useCallback(
    async (pageToLoad = page, keyword = q.trim()) => {
      setLoading(true);
      setErr(null);

      try {
        const response = await layDanhSachHoaDon(pageToLoad, LIMIT, keyword);
        const items = extractArray<HoaDon>(response);
        const meta = extractMeta(response);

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

        if (isModalOpen && mode === "create" && !form.MA_HOA_DON) {
          setForm((prev) => ({
            ...prev,
            MA_HOA_DON: taoMaHoaDonTiepTheo(items),
          }));
        }
      } catch (e) {
        console.error("Lỗi tải dữ liệu hóa đơn:", e);
        setErr("Lỗi tải dữ liệu hóa đơn.");
        setDs([]);
        setTotalItems(0);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    },
    [page, q, isModalOpen, mode, form.MA_HOA_DON],
  );

  const fetchOptions = React.useCallback(async () => {
    try {
      const [lichHenRes, khuyenMaiRes, sanPhamRes] = await Promise.all([
        layDanhSachLichHen?.(1, 9999, "") ?? Promise.resolve([]),
        layDanhSachKhuyenMai?.(1, 9999, "") ?? Promise.resolve([]),
        layDanhSachHangHoa?.(1, 9999, "", 1) ?? Promise.resolve([]),
      ]);

      setDsLichHen(extractArray<LichHenOption>(lichHenRes));
      setDsKhuyenMai(extractArray<KhuyenMaiOption>(khuyenMaiRes));
      setDsSanPham(extractArray<SanPhamOption>(sanPhamRes));
    } catch (e) {
      console.error("Lỗi tải combobox:", e);
    }
  }, []);

  React.useEffect(() => {
    fetchData(page);
  }, [page, fetchData]);

  React.useEffect(() => {
    fetchOptions();
  }, [fetchOptions]);

  function onSearch() {
    setErr(null);
    setSuccessMsg(null);
    setPage(1);
    fetchData(1, q.trim());
  }

  function onRefresh() {
    setErr(null);
    setSuccessMsg(null);
    setQ("");
    setPage(1);
    fetchData(1, "");
    fetchOptions();
  }

  function openCreate() {
    setMode("create");
    setErr(null);
    setSuccessMsg(null);
    setForm({
      ...emptyForm,
      MA_HOA_DON: taoMaHoaDonTiepTheo(ds),
      PHUONG_THUC_THANH_TOAN: "Tiền mặt",
      TRANG_THAI_THANH_TOAN: "Chưa thanh toán",
    });
    setIsModalOpen(true);
  }

  function openEdit(x: HoaDon) {
    setMode("edit");
    setErr(null);
    setSuccessMsg(null);

    const chiTietRaw =
      (x as any)?.DANH_SACH_SAN_PHAM ||
      (x as any)?.HOA_DON_SAN_PHAMS ||
      (x as any)?.data?.DANH_SACH_SAN_PHAM ||
      [];

    const items: HoaDonSanPhamFormItem[] = Array.isArray(chiTietRaw)
      ? chiTietRaw.map((item: any) => ({
          SAN_PHAM_ID: Number(item.HANG_HOA_ID || item.SAN_PHAM_ID),
          TEN_SAN_PHAM: item?.HANG_HOA?.TEN_HANG || item?.TEN_SAN_PHAM || "",
          MA_SAN_PHAM: item?.HANG_HOA?.MA_HANG || item?.MA_SAN_PHAM || "",
          DON_GIA: Number(item.DON_GIA || 0),
          SO_LUONG: Number(item.SO_LUONG || 0),
          THANH_TIEN: Number(item.THANH_TIEN || 0),
          SO_LUONG_TON: Number(item?.SAN_PHAM?.SO_LUONG_TON || 0),
        }))
      : [];

    const lichHen = dsLichHen.find(
      (item) => String(item.ID) === String(x.LICH_HEN_ID),
    );
    const tienDichVuFromLichHen = getTienDichVuFromLichHen(lichHen);

    setForm({
      ID: x.ID,
      MA_HOA_DON: x.MA_HOA_DON ?? "",
      LICH_HEN_ID: String(x.LICH_HEN_ID ?? ""),
      KHUYEN_MAI_ID:
        x.KHUYEN_MAI_ID !== null && x.KHUYEN_MAI_ID !== undefined
          ? String(x.KHUYEN_MAI_ID)
          : "",
      TIEN_DICH_VU: String(
        tienDichVuFromLichHen || Number((x as any).TIEN_DICH_VU || 0),
      ),
      TIEN_COC: String((x as any).TIEN_COC || 0),
      PHUONG_THUC_THANH_TOAN: paymentMethodToText(x.PHUONG_THUC_THANH_TOAN),
      TRANG_THAI_THANH_TOAN:
        paymentStatusToText(x.TRANG_THAI_THANH_TOAN) || "Chưa thanh toán",
      NGAY_THANH_TOAN: formatDateInput((x as any).NGAY_THANH_TOAN),
      GHI_CHU: (x as any).GHI_CHU ?? "",
      DANH_SACH_SAN_PHAM: items,
    });

    setIsModalOpen(true);
  }

  function themSanPhamVaoHoaDon() {
    setErr(null);

    const sanPham = dsSanPham.find(
      (x) => String(x.ID) === String(selectedSanPhamId),
    );

    if (!sanPham) {
      setErr("Vui lòng chọn sản phẩm.");
      return;
    }

    const soLuong = Number(selectedSoLuong || 0);

    if (!Number.isInteger(soLuong) || soLuong <= 0) {
      setErr("Số lượng phải lớn hơn 0.");
      return;
    }

    if (soLuong > Number(sanPham.SO_LUONG_TON || 0)) {
      setErr(`Sản phẩm chỉ còn ${sanPham.SO_LUONG_TON} trong kho.`);
      return;
    }

    const existedIndex = form.DANH_SACH_SAN_PHAM.findIndex(
      (x) => x.SAN_PHAM_ID === sanPham.ID,
    );

    if (existedIndex >= 0) {
      const current = form.DANH_SACH_SAN_PHAM[existedIndex];
      const newQty = Number(current.SO_LUONG) + soLuong;

      if (newQty > Number(sanPham.SO_LUONG_TON || 0)) {
        setErr(`Tổng số lượng vượt tồn kho. Chỉ còn ${sanPham.SO_LUONG_TON}.`);
        return;
      }

      const updated = [...form.DANH_SACH_SAN_PHAM];
      updated[existedIndex] = {
        ...current,
        SO_LUONG: newQty,
        THANH_TIEN: newQty * current.DON_GIA,
      };

      setForm((p) => ({
        ...p,
        DANH_SACH_SAN_PHAM: updated,
      }));
    } else {
      const donGia = Number(sanPham.GIA_BAN || 0);

      setForm((p) => ({
        ...p,
        DANH_SACH_SAN_PHAM: [
          ...p.DANH_SACH_SAN_PHAM,
          {
            SAN_PHAM_ID: sanPham.ID,
            TEN_SAN_PHAM: sanPham.TEN_HANG,
            MA_SAN_PHAM: sanPham.MA_HANG,
            DON_GIA: donGia,
            SO_LUONG: soLuong,
            THANH_TIEN: donGia * soLuong,
            SO_LUONG_TON: Number(sanPham.SO_LUONG_TON || 0),
          },
        ],
      }));
    }

    setSelectedSanPhamId("");
    setSelectedSoLuong("1");
    setShowProductModal(false);
  }

  function capNhatSoLuongSanPham(sanPhamId: number, qtyText: string) {
    const val = onlyDigits(qtyText);

    setForm((prev) => ({
      ...prev,
      DANH_SACH_SAN_PHAM: prev.DANH_SACH_SAN_PHAM.map((item) => {
        if (item.SAN_PHAM_ID !== sanPhamId) return item;

        let finalVal = val;
        if (val !== "" && Number(val) > item.SO_LUONG_TON) {
          finalVal = String(item.SO_LUONG_TON);
        }

        const num = finalVal === "" ? 0 : Number(finalVal);

        return {
          ...item,
          SO_LUONG: finalVal,
          THANH_TIEN: num * item.DON_GIA,
        };
      }),
    }));
  }

  function xoaSanPhamKhoiHoaDon(sanPhamId: number) {
    setForm((prev) => ({
      ...prev,
      DANH_SACH_SAN_PHAM: prev.DANH_SACH_SAN_PHAM.filter(
        (x) => x.SAN_PHAM_ID !== sanPhamId,
      ),
    }));
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    if (!form.MA_HOA_DON.trim() || !form.LICH_HEN_ID.trim()) {
      setErr("Vui lòng nhập Mã hóa đơn và chọn Lịch hẹn.");
      return;
    }

    const hasInvalidQty = form.DANH_SACH_SAN_PHAM.some(
      (item) => item.SO_LUONG === "" || Number(item.SO_LUONG) <= 0,
    );
    if (hasInvalidQty) {
      setErr("Vui lòng nhập số lượng sản phẩm lớn hơn 0.");
      return;
    }

    if (Number.isNaN(tienDichVu) || tienDichVu < 0) {
      setErr("Tiền dịch vụ không hợp lệ.");
      return;
    }

    if (mode === "edit") {
      if (!form.ID) {
        setErr("Thiếu ID hóa đơn.");
        return;
      }
      setConfirmOpen(true);
      return;
    }

    setMutating(true);

    try {
      const payload = {
        MA_HOA_DON: form.MA_HOA_DON.trim().toUpperCase(),
        LICH_HEN_ID: Number(form.LICH_HEN_ID),
        KHUYEN_MAI_ID: toNumberOrUndefined(form.KHUYEN_MAI_ID),
        TIEN_DICH_VU: tienDichVu,

        GIAM_GIA: tongGiamGia,
        TIEN_COC: tienDaCoc,

        PHUONG_THUC_THANH_TOAN:
          paymentMethodToApi(form.PHUONG_THUC_THANH_TOAN) || undefined,
        TRANG_THAI_THANH_TOAN:
          paymentStatusToApi(form.TRANG_THAI_THANH_TOAN) || "CHUA_THANH_TOAN",
        NGAY_THANH_TOAN:
          form.TRANG_THAI_THANH_TOAN === "Đã thanh toán"
            ? form.NGAY_THANH_TOAN || new Date().toISOString().split("T")[0]
            : undefined,
        GHI_CHU: form.GHI_CHU.trim() || undefined,
        DANH_SACH_SAN_PHAM: form.DANH_SACH_SAN_PHAM.map((item) => ({
          HANG_HOA_ID: item.SAN_PHAM_ID,
          SO_LUONG: Number(item.SO_LUONG),
        })),
      };

      await taoHoaDon(payload);
      setPage(1);
      await fetchData(1, q.trim());

      setIsModalOpen(false);
      setForm(emptyForm);
      showSuccess("Thêm hóa đơn thành công.");
    } catch (e: any) {
      console.error("Lỗi submitForm:", e?.response?.data || e);
      const msg = e?.response?.data?.message || e?.message || "Lỗi thao tác";
      setErr(Array.isArray(msg) ? msg.join(", ") : String(msg));
    } finally {
      setMutating(false);
    }
  }

  async function handleConfirmUpdate() {
    if (!form.ID) {
      setErr("Thiếu ID hóa đơn.");
      return;
    }

    setConfirmOpen(false);
    setMutating(true);

    try {
      const payload = {
        LICH_HEN_ID: Number(form.LICH_HEN_ID),
        KHUYEN_MAI_ID: toNumberOrUndefined(form.KHUYEN_MAI_ID),
        TIEN_DICH_VU: tienDichVu,
        GIAM_GIA: tongGiamGia,
        TIEN_COC: tienDaCoc,
        PHUONG_THUC_THANH_TOAN:
          paymentMethodToApi(form.PHUONG_THUC_THANH_TOAN) || undefined,
        TRANG_THAI_THANH_TOAN:
          paymentStatusToApi(form.TRANG_THAI_THANH_TOAN) || "CHUA_THANH_TOAN",
        NGAY_THANH_TOAN:
          form.TRANG_THAI_THANH_TOAN === "Đã thanh toán"
            ? form.NGAY_THANH_TOAN || new Date().toISOString().split("T")[0]
            : undefined,
        GHI_CHU: form.GHI_CHU.trim() || undefined,
        DANH_SACH_SAN_PHAM: form.DANH_SACH_SAN_PHAM.map((item) => ({
          HANG_HOA_ID: item.SAN_PHAM_ID,
          SO_LUONG: Number(item.SO_LUONG),
        })),
      };

      await capNhatHoaDon(form.ID, payload);
      await fetchData(page, q.trim());

      setIsModalOpen(false);
      setForm(emptyForm);
      showSuccess("Cập nhật hóa đơn thành công.");
    } catch (e: any) {
      console.error("Lỗi cập nhật hóa đơn:", e?.response?.data || e);
      const msg = e?.response?.data?.message || e?.message || "Lỗi thao tác";
      const errText = Array.isArray(msg) ? msg.join(", ") : String(msg);
      setIsModalOpen(false);
      showError(errText);
    } finally {
      setMutating(false);
    }
  }

  function onDelete(x: HoaDon) {
    setDeleteTarget(x);
    setDeleteConfirmOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget?.ID) return;

    setDeleteConfirmOpen(false);
    setMutating(true);

    try {
      await xoaHoaDon(deleteTarget.ID);

      const maHoaDonDaXoa = deleteTarget.MA_HOA_DON ?? "";
      const newTotalItems = Math.max(0, totalItems - 1);
      const newTotalPages = Math.max(1, Math.ceil(newTotalItems / LIMIT));
      const nextPage = Math.min(page, newTotalPages);

      setDeleteTarget(null);
      setPage(nextPage);
      await fetchData(nextPage, q.trim());

      showSuccess(
        maHoaDonDaXoa
          ? `Xóa hóa đơn ${maHoaDonDaXoa} thành công.`
          : "Xóa hóa đơn thành công.",
      );
    } catch (e: any) {
      console.error("Lỗi xoá hóa đơn:", e);
      setErr(e?.response?.data?.message || e?.message || "Lỗi khi xoá");
    } finally {
      setMutating(false);
    }
  }

  return (
    <div className={styles["kh-page"]}>
      <div className={styles["kh-flat"]}>
        <div className={styles["kh-header"]}>
          <h1 className={styles["kh-title"]}>Quản lý hóa đơn</h1>
        </div>

        <div className={styles["kh-section"]}>
          <h2 className={styles["kh-subtitle"]}>Danh sách hóa đơn</h2>

          <div className={styles["kh-toolbar"]}>
            <div className={styles["kh-toolbar-left"]}>
              <button
                className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                onClick={openCreate}
                disabled={mutating}
                type="button"
              >
                + Thêm hóa đơn
              </button>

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
                  placeholder="Tìm theo mã hóa đơn hoặc ghi chú..."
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

          {toastErr && (
            <div
              style={{
                position: "fixed",
                top: "100px",
                left: "50%",
                transform: "translateX(-50%)",
                zIndex: 9999,
                padding: "16px 28px",
                borderRadius: "8px",
                backgroundColor: "#ef4444",
                color: "#fff",
                fontWeight: "bold",
                fontSize: "15px",
                boxShadow: "0 8px 24px rgba(239,68,68,0.35)",
                animation: "slideIn 0.3s ease",
                maxWidth: "90vw",
              }}
            >
              ⚠️ {toastErr}
            </div>
          )}

          {successMsg && (
            <div
              className={styles["kh-alert"]}
              style={{
                background: "#e8fff0",
                border: "1px solid #b7ebc6",
                color: "#1f7a3d",
                marginTop: 12,
              }}
            >
              {successMsg}
            </div>
          )}

          <div className={styles["kh-table-wrap"]}>
            <div className={styles["kh-table-scroll"]}>
              <table className={styles["kh-table"]}>
                <thead>
                  <tr>
                    <th className={styles["col-stt"]}>STT</th>
                    <th className={styles["col-ma"]}>Mã hóa đơn</th>
                    <th>Lịch hẹn</th>
                    <th>Tổng tiền</th>
                    <th>Giảm giá (KM)</th>
                    <th>Tiền cọc</th>
                    <th>Thành tiền</th>
                    <th>Thanh toán</th>
                    <th className={styles["col-status"]}>Trạng thái</th>
                    <th className={styles["col-actions"]}>Thao tác</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={10} className={styles["kh-empty"]}>
                        Đang tải...
                      </td>
                    </tr>
                  ) : ds.length === 0 ? (
                    <tr>
                      <td colSpan={10} className={styles["kh-empty"]}>
                        Không có dữ liệu
                      </td>
                    </tr>
                  ) : (
                    ds.map((x, idx) => {
                      const key = String(x.ID ?? x.MA_HOA_DON ?? idx);
                      const isPaid =
                        paymentStatusToText(x.TRANG_THAI_THANH_TOAN) ===
                        "Đã thanh toán";

                      const lichHen = dsLichHen.find(
                        (lh) => String(lh.ID) === String(x.LICH_HEN_ID),
                      );

                      return (
                        <tr key={key}>
                          <td className={styles["col-stt"]}>
                            {(page - 1) * LIMIT + idx + 1}
                          </td>

                          <td className={styles["col-ma"]}>
                            <span className={styles["kh-strong"]}>
                              {x.MA_HOA_DON ?? ""}
                            </span>
                          </td>

                          <td>
                            <span
                              style={{ fontSize: "14px", color: "#334155" }}
                            >
                              {getLichHenDisplay(lichHen)}
                            </span>
                          </td>
                          <td>{formatMoney((x as any).TONG_TIEN)}</td>

                          <td style={{ color: "#10b981", fontWeight: "500" }}>
                            {formatMoney((x as any).GIAM_GIA)}
                          </td>

                          <td style={{ color: "#722ed1", fontWeight: "600" }}>
                            {formatMoney((x as any).TIEN_COC)}
                          </td>

                          <td>
                            <span className={styles["kh-strong"]}>
                              {formatMoney((x as any).THANH_TIEN)}
                            </span>
                          </td>

                          <td>
                            {paymentMethodDisplay(
                              (x as any).PHUONG_THUC_THANH_TOAN,
                            )}
                          </td>

                          <td className={styles["col-status"]}>
                            <span
                              className={`${styles["kh-badge"]} ${
                                isPaid
                                  ? styles["kh-badge--active"]
                                  : styles["kh-badge--inactive"]
                              }`}
                            >
                              {paymentStatusDisplay(x.TRANG_THAI_THANH_TOAN)}
                            </span>
                          </td>

                          <td className={styles["col-actions"]}>
                            <div className={styles["kh-inline-actions"]}>
                              <button
                                type="button"
                                className={`${styles["kh-icon-action"]} ${styles["kh-icon-edit"]}`}
                                title="Chỉnh sửa"
                                onClick={() => openEdit(x)}
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                className={`${styles["kh-icon-action"]} ${styles["kh-icon-delete"]}`}
                                title="Xoá"
                                onClick={() => onDelete(x)}
                              >
                                <Trash2 size={16} />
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
          </div>

          <div className={styles["kh-pagination"]}>
            <div className={styles["kh-pagination-summary"]}>
              Tổng: {totalItems} hóa đơn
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

      {isModalOpen && (
        <div className={styles["kh-modal-overlay"]}>
          <div className={styles["kh-modal"]} style={{ maxWidth: 800 }}>
            <div className={styles["kh-modal-header"]}>
              <div className={styles["kh-modal-title"]}>
                {mode === "create" ? "Thêm mới hóa đơn" : "Cập nhật hóa đơn"}
              </div>

              <button
                className={styles["kh-icon-btn"]}
                onClick={() => setIsModalOpen(false)}
                type="button"
              >
                ✕
              </button>
            </div>

            <form className={styles["kh-form"]} onSubmit={submitForm}>
              {/* === Nhóm 1: Thông tin hóa đơn === */}
              <h3
                style={{
                  fontSize: "16px",
                  fontWeight: "600",
                  marginBottom: "12px",
                  color: "#334155",
                  borderBottom: "1px solid #e2e8f0",
                  paddingBottom: "8px",
                }}
              >
                Thông tin chung
              </h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "16px",
                  marginBottom: "20px",
                }}
              >
                <label className={styles["kh-field"]}>
                  <span>Mã hóa đơn *</span>
                  <input
                    className={styles["kh-input"]}
                    value={form.MA_HOA_DON}
                    readOnly={mode === "create"}
                    disabled={mode === "edit"}
                    style={{ backgroundColor: "#f8fafc" }}
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Ngày thanh toán</span>
                  <input
                    type="date"
                    className={styles["kh-input"]}
                    value={form.NGAY_THANH_TOAN}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        NGAY_THANH_TOAN: e.target.value,
                      }))
                    }
                  />
                </label>

                <label
                  className={styles["kh-field"]}
                  style={{ gridColumn: "span 2" }}
                >
                  <span>Lịch hẹn *</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.LICH_HEN_ID}
                    onChange={(e) => {
                      const lichHenId = e.target.value;
                      const lichHen = dsLichHen.find(
                        (x) => String(x.ID) === String(lichHenId),
                      );
                      const tienDichVuSelected =
                        getTienDichVuFromLichHen(lichHen);
                      const tienCocSelected =
                        lichHen?.TRANG_THAI === "DEPOSITED" ? "50000" : "0";

                      const thongTin = lichHen as any;
                      const ngayHenRaw =
                        thongTin?.NGAY_HEN ||
                        thongTin?.ngay_hen ||
                        thongTin?.THOI_GIAN ||
                        thongTin?.thoi_gian ||
                        thongTin?.CREATED_AT ||
                        thongTin?.createdAt;

                      let ngayThanhToanMoi = "";

                      if (ngayHenRaw) {
                        if (
                          typeof ngayHenRaw === "string" &&
                          ngayHenRaw.includes("/")
                        ) {
                          const datePart = ngayHenRaw.split(" ")[0];
                          const parts = datePart.split("/");
                          if (parts.length === 3) {
                            ngayThanhToanMoi = `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
                          }
                        } else {
                          ngayThanhToanMoi = formatDateInput(ngayHenRaw);
                        }
                      }

                      if (!ngayThanhToanMoi && lichHenId) {
                        ngayThanhToanMoi = new Date()
                          .toISOString()
                          .split("T")[0];
                      }

                      setForm((p) => ({
                        ...p,
                        LICH_HEN_ID: lichHenId,
                        TIEN_DICH_VU: String(tienDichVuSelected),
                        TIEN_COC: tienCocSelected,
                        KHUYEN_MAI_ID: "",
                        NGAY_THANH_TOAN: ngayThanhToanMoi || p.NGAY_THANH_TOAN,
                      }));
                    }}
                  >
                    <option value="">-- Chọn lịch hẹn --</option>
                    {dsLichHen.map((item) => (
                      <option key={item.ID} value={item.ID}>
                        #{item.ID} - {getLichHenDisplay(item)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* === Nhóm 2: Chi phí & Khuyến mãi === */}
              <h3
                style={{
                  fontSize: "16px",
                  fontWeight: "600",
                  marginBottom: "12px",
                  color: "#334155",
                  borderBottom: "1px solid #e2e8f0",
                  paddingBottom: "8px",
                }}
              >
                Chi phí & Thanh toán
              </h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "16px",
                  marginBottom: "20px",
                }}
              >
                <label
                  className={styles["kh-field"]}
                  style={{ gridColumn: "span 2" }}
                >
                  <span>Khuyến mãi áp dụng</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.KHUYEN_MAI_ID}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, KHUYEN_MAI_ID: e.target.value }))
                    }
                  >
                    <option value="">-- Không áp dụng --</option>
                    {dsKhuyenMai
                      .filter((x) => x.TRANG_THAI !== false)
                      .map((item) => (
                        <option key={item.ID} value={item.ID}>
                          {item.TEN_KHUYEN_MAI} (Giảm{" "}
                          {Number(item.GIA_TRI_GIAM || 0)}%)
                        </option>
                      ))}
                  </select>
                </label>

                <label
                  className={styles["kh-field"]}
                  style={{ gridColumn: "span 2" }}
                >
                  <span>Tiền khách đã cọc online (VNĐ)</span>
                  <input
                    type="text"
                    className={styles["kh-input"]}
                    style={{
                      color: "#722ed1",
                      fontWeight: "bold",
                      backgroundColor: "#f3f4f6",
                      cursor: "not-allowed",
                    }}
                    value={form.TIEN_COC}
                    readOnly
                    placeholder="0"
                  />
                </label>

                <label className={styles["kh-field"]}>
                  <span>Phương thức thanh toán</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.PHUONG_THUC_THANH_TOAN}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        PHUONG_THUC_THANH_TOAN: e.target
                          .value as PhuongThucThanhToanUI,
                      }))
                    }
                  >
                    <option value="Tiền mặt">Tiền mặt</option>
                    <option value="Chuyển khoản">Chuyển khoản</option>
                    <option value="Thẻ">Thẻ</option>
                  </select>
                </label>

                <label className={styles["kh-field"]}>
                  <span>Trạng thái</span>
                  <select
                    className={styles["kh-input"]}
                    value={form.TRANG_THAI_THANH_TOAN}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        TRANG_THAI_THANH_TOAN: e.target
                          .value as TrangThaiThanhToanUI,
                      }))
                    }
                  >
                    <option value="Chưa thanh toán">Chưa thanh toán</option>
                    <option value="Đã thanh toán">Đã thanh toán</option>
                    <option value="Đã hủy">Đã hủy</option>
                  </select>
                </label>
              </div>

              {/* === Nhóm 3: Dịch vụ & Sản phẩm đính kèm === */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "1px solid #e2e8f0",
                  paddingBottom: "8px",
                  marginBottom: "12px",
                }}
              >
                <h3
                  style={{
                    fontSize: "16px",
                    fontWeight: "600",
                    color: "#334155",
                    margin: 0,
                  }}
                >
                  Sản phẩm & Dịch vụ
                </h3>
                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-soft"]}`}
                  style={{ padding: "4px 12px", fontSize: "13px" }}
                  onClick={() => setShowProductModal(true)}
                >
                  + Thêm sản phẩm
                </button>
              </div>

              <div
                style={{
                  backgroundColor: "#f8fafc",
                  padding: "12px",
                  borderRadius: "8px",
                  marginBottom: "16px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "8px",
                    fontWeight: "500",
                    color: "#475569",
                  }}
                >
                  <span>Tiền dịch vụ (từ Lịch hẹn):</span>
                  <span>{formatMoney(tienDichVu)}</span>
                </div>
              </div>

              {/* Bảng sản phẩm */}
              {form.DANH_SACH_SAN_PHAM.length > 0 && (
                <div
                  className={styles["kh-table-wrap"]}
                  style={{ marginBottom: "20px" }}
                >
                  <div className={styles["kh-table-scroll"]}>
                    <table
                      className={styles["kh-table"]}
                      style={{ minWidth: "100%" }}
                    >
                      <thead>
                        <tr>
                          <th>Tên sản phẩm</th>
                          <th>Đơn giá</th>
                          <th>Số lượng</th>
                          <th>Thành tiền</th>
                          <th style={{ width: 60 }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {form.DANH_SACH_SAN_PHAM.map((item) => (
                          <tr key={item.SAN_PHAM_ID}>
                            <td>
                              <div
                                style={{ fontSize: "14px", fontWeight: "500" }}
                              >
                                {item.TEN_SAN_PHAM}
                              </div>
                              <div
                                style={{ fontSize: "12px", color: "#64748b" }}
                              >
                                Tồn: {item.SO_LUONG_TON}
                              </div>
                            </td>
                            <td>{formatMoney(item.DON_GIA)}</td>
                            <td style={{ width: 100 }}>
                              <input
                                className={styles["kh-input"]}
                                style={{
                                  padding: "4px 8px",
                                  textAlign: "center",
                                }}
                                value={String(item.SO_LUONG)}
                                onChange={(e) =>
                                  capNhatSoLuongSanPham(
                                    item.SAN_PHAM_ID,
                                    e.target.value,
                                  )
                                }
                              />
                            </td>
                            <td style={{ fontWeight: "600" }}>
                              {formatMoney(item.THANH_TIEN)}
                            </td>
                            <td>
                              <button
                                type="button"
                                className={`${styles["kh-icon-action"]} ${styles["kh-icon-delete"]}`}
                                onClick={() =>
                                  xoaSanPhamKhoiHoaDon(item.SAN_PHAM_ID)
                                }
                              >
                                <Trash2 size={16} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <label
                className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}
              >
                <span>Ghi chú hóa đơn</span>
                <textarea
                  className={styles["kh-textarea"]}
                  rows={2}
                  value={form.GHI_CHU}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, GHI_CHU: e.target.value }))
                  }
                  placeholder="Khách yêu cầu hóa đơn đỏ, xuất VAT..."
                />
              </label>

              {/* Tổng kết tiền */}
              <div
                style={{
                  backgroundColor: "#eff6ff",
                  padding: "16px",
                  borderRadius: "8px",
                  marginTop: "24px",
                  border: "1px dashed #bfdbfe",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "8px",
                    fontSize: "14px",
                    color: "#475569",
                  }}
                >
                  <span>Tổng tiền (Dịch vụ + Sản phẩm):</span>
                  <span>{formatMoney(tongTien)}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "8px",
                    fontSize: "14px",
                    color: "#10b981",
                  }}
                >
                  <span>Giảm giá khuyến mãi:</span>
                  <span>- {formatMoney(tongGiamGia)}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "8px",
                    fontSize: "14px",
                    color: "#722ed1",
                    fontWeight: "600",
                  }}
                >
                  <span>Tiền khách đã cọc:</span>
                  <span>- {formatMoney(tienDaCoc)}</span>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    paddingTop: "8px",
                    borderTop: "1px solid #bfdbfe",
                    fontSize: "18px",
                    fontWeight: "700",
                    color: "#1d4ed8",
                  }}
                >
                  <span>Thành tiền (Thu thêm):</span>
                  <span>{formatMoney(thanhTien)}</span>
                </div>
              </div>

              <div
                className={styles["kh-modal-actions"]}
                style={{ marginTop: "24px" }}
              >
                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-soft"]}`}
                  onClick={() => setIsModalOpen(false)}
                >
                  Huỷ
                </button>

                <button
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                  type="submit"
                  disabled={mutating}
                >
                  {mutating
                    ? "Đang lưu..."
                    : mode === "create"
                      ? "Lưu hóa đơn"
                      : "Cập nhật hóa đơn"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal chọn sản phẩm */}
      {showProductModal && (
        <div className={styles["kh-modal-overlay"]} style={{ zIndex: 1000 }}>
          <div className={styles["kh-modal"]} style={{ maxWidth: 500 }}>
            <div className={styles["kh-modal-header"]}>
              <div className={styles["kh-modal-title"]}>Thêm sản phẩm phụ</div>
              <button
                className={styles["kh-icon-btn"]}
                onClick={() => setShowProductModal(false)}
                type="button"
              >
                ✕
              </button>
            </div>

            <div className={styles["kh-form"]}>
              <div
                className={styles["kh-grid"]}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                <label className={styles["kh-field"]}>
                  <span>Sản phẩm</span>
                  <select
                    className={styles["kh-input"]}
                    value={selectedSanPhamId}
                    onChange={(e) => setSelectedSanPhamId(e.target.value)}
                  >
                    <option value="">-- Chọn sản phẩm --</option>
                    {dsSanPham
                      .filter(
                        (x) =>
                          x.DANG_HOAT_DONG !== false &&
                          Number(x.SO_LUONG_TON || 0) > 0,
                      )
                      .map((item) => (
                        <option key={item.ID} value={item.ID}>
                          {item.TEN_HANG} - {formatMoney(item.GIA_BAN)} (Tồn:{" "}
                          {item.SO_LUONG_TON})
                        </option>
                      ))}
                  </select>
                </label>

                <label className={styles["kh-field"]}>
                  <span>Số lượng</span>
                  <input
                    className={styles["kh-input"]}
                    value={selectedSoLuong}
                    onChange={(e) =>
                      setSelectedSoLuong(onlyDigits(e.target.value))
                    }
                    placeholder="Nhập số lượng"
                  />
                </label>
              </div>

              <div
                className={styles["kh-modal-actions"]}
                style={{ marginTop: "24px" }}
              >
                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-soft"]}`}
                  onClick={() => setShowProductModal(false)}
                >
                  Đóng
                </button>
                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                  onClick={themSanPhamVaoHoaDon}
                >
                  Thêm vào hóa đơn
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {confirmOpen && (
        <div className={styles["kh-modal-overlay"]} style={{ zIndex: 1000 }}>
          <div
            className={`${styles["kh-modal"]} ${styles["kh-confirm-modal"]}`}
          >
            <div className={styles["kh-modal-header"]}>
              <div className={styles["kh-modal-title"]}>Xác nhận cập nhật</div>

              <button
                className={styles["kh-icon-btn"]}
                onClick={() => setConfirmOpen(false)}
                type="button"
              >
                ✕
              </button>
            </div>

            <div
              className={`${styles["kh-form"]} ${styles["kh-confirm-body"]}`}
            >
              <p className={styles["kh-confirm-text"]}>
                Bạn có chắc chắn muốn cập nhật hóa đơn này không?
              </p>

              <div className={styles["kh-modal-actions"]}>
                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-soft"]}`}
                  onClick={() => setConfirmOpen(false)}
                  disabled={mutating}
                >
                  Huỷ
                </button>

                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                  onClick={handleConfirmUpdate}
                  disabled={mutating}
                >
                  {mutating ? "Đang cập nhật..." : "Xác nhận"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteConfirmOpen && (
        <div className={styles["kh-modal-overlay"]}>
          <div
            className={`${styles["kh-modal"]} ${styles["kh-confirm-modal"]}`}
          >
            <div className={styles["kh-modal-header"]}>
              <div className={styles["kh-modal-title"]}>Xác nhận xoá</div>

              <button
                className={styles["kh-icon-btn"]}
                onClick={() => {
                  setDeleteConfirmOpen(false);
                  setDeleteTarget(null);
                }}
                type="button"
              >
                ✕
              </button>
            </div>

            <div
              className={`${styles["kh-form"]} ${styles["kh-confirm-body"]}`}
            >
              <p className={styles["kh-confirm-text"]}>
                Bạn có chắc chắn muốn xoá hóa đơn{" "}
                <strong>{deleteTarget?.MA_HOA_DON ?? ""}</strong> không?
              </p>

              <div className={styles["kh-modal-actions"]}>
                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-soft"]}`}
                  onClick={() => {
                    setDeleteConfirmOpen(false);
                    setDeleteTarget(null);
                  }}
                  disabled={mutating}
                >
                  Huỷ
                </button>

                <button
                  type="button"
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                  onClick={handleConfirmDelete}
                  disabled={mutating}
                >
                  {mutating ? "Đang xoá..." : "Xác nhận xoá"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
