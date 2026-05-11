"use client";

import * as React from "react";
import {
  AlertTriangle,
  History,
  Package,
  Pencil,
  RotateCcw,
  Settings2,
  Trash2,
  Truck,
} from "lucide-react";

import type { DichVuVatTu, KhoHangHoa, LichSuNhapXuat, NhaPhanPhoi } from "src/app/types/khoHangHoa";
import { LoaiHangHoa, type LoaiHangHoaType } from "src/app/types/khoHangHoa";
import styles from "./kho-hang.module.css";
import {
  capNhatNhaPhanPhoi,
  layDanhSachHangHoa,
  layDanhSachNhaPhanPhoi,
  layHangHoaTheoNpp,
  layLichSuNhapXuat,
  layMappingTheoDichVu,
  taoMapping,
  taoNhaPhanPhoi,
  xoaHangHoa,
  xoaMapping,
  xoaNhaPhanPhoi,
} from "src/app/services/khoHangHoa.service";
import { layDanhSachDichVu } from "src/app/services/dichVu.service";
import { getErrorMessage } from "src/app/lib/getErrorMessage";
import type { DichVu } from "src/app/types/dichVu";
import { HangHoaFormModal } from "src/components/kho-hang/HangHoaFormModal";
import { LoaiHangBadge } from "src/components/kho-hang/LoaiHangBadge";
import { formatCurrency, formatDate, getImageUrl } from "src/components/kho-hang/inventoryUtils";

type TabId = "kho" | "lichsu" | "npp" | "dinhmuc";

const LIMIT = 10;
const LIMIT_HISTORY = 20;

const FILTER_TABS: { value: LoaiHangHoaType | ""; label: string }[] = [
  { value: "", label: "Tất cả" },
  { value: LoaiHangHoa.BAN_LE, label: "Bán lẻ" },
  { value: LoaiHangHoa.TIEU_HAO, label: "Tiêu hao" },
  { value: LoaiHangHoa.CA_HAI, label: "Dùng chung" },
];

export default function PageKhoHangHoa() {
  const [activeTab, setActiveTab] = React.useState<TabId>("kho");

  const [loading, setLoading] = React.useState(false);
  const [mutating, setMutating] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  const [ds, setDs] = React.useState<KhoHangHoa[]>([]);
  const [q, setQ] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [totalItems, setTotalItems] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [loaiHangFilter, setLoaiHangFilter] = React.useState<LoaiHangHoaType | "">("");

  const [lichSu, setLichSu] = React.useState<LichSuNhapXuat[]>([]);
  const [historyPage, setHistoryPage] = React.useState(1);
  const [historyTotalPages, setHistoryTotalPages] = React.useState(1);
  const [historyTotal, setHistoryTotal] = React.useState(0);
  const [historyFilter, setHistoryFilter] = React.useState<"" | "NHAP" | "XUAT">("");

  const [npps, setNpps] = React.useState<NhaPhanPhoi[]>([]);
  const [isNppModalOpen, setIsNppModalOpen] = React.useState(false);
  const [nppMode, setNppMode] = React.useState<"create" | "edit">("create");
  const [nppForm, setNppForm] = React.useState({
    ID: undefined as number | undefined,
    TEN_NHA_PHAN_PHOI: "",
    SO_DIEN_THOAI: "",
    DIA_CHI: "",
    GHI_CHU: "",
  });
  const [confirmDeleteNpp, setConfirmDeleteNpp] = React.useState<NhaPhanPhoi | null>(null);
  const [nppVatTuModalOpen, setNppVatTuModalOpen] = React.useState(false);
  const [nppVatTus, setNppVatTus] = React.useState<KhoHangHoa[]>([]);

  const [dichVus, setDichVus] = React.useState<DichVu[]>([]);
  const [selectedDichVuId, setSelectedDichVuId] = React.useState<number | "">("");
  const [mappings, setMappings] = React.useState<DichVuVatTu[]>([]);
  const [hangHoaMappingOptions, setHangHoaMappingOptions] = React.useState<KhoHangHoa[]>([]);
  const [isMappingModalOpen, setIsMappingModalOpen] = React.useState(false);
  const [mappingForm, setMappingForm] = React.useState({ HANG_HOA_ID: "", SO_LUONG_SU_DUNG: "" });
  const [confirmDeleteMapping, setConfirmDeleteMapping] = React.useState<DichVuVatTu | null>(null);

  const [formModalOpen, setFormModalOpen] = React.useState(false);
  const [formMode, setFormMode] = React.useState<"create" | "edit">("create");
  const [formItem, setFormItem] = React.useState<KhoHangHoa | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<KhoHangHoa | null>(null);

  const fetchHangHoa = React.useCallback(
    async (pageToLoad = page, keyword = q.trim(), loai = loaiHangFilter) => {
      setLoading(true);
      setErr(null);
      try {
        const res = await layDanhSachHangHoa(pageToLoad, LIMIT, keyword, loai || "");
        setDs(res.data || []);
        setTotalItems(res.meta?.totalItems ?? 0);
        setTotalPages(res.meta?.totalPages ?? 1);
        setPage(res.meta?.currentPage ?? pageToLoad);
      } catch (e) {
        setErr(getErrorMessage(e));
        setDs([]);
      } finally {
        setLoading(false);
      }
    },
    [page, q, loaiHangFilter]
  );

  const fetchLichSu = React.useCallback(
    async (pg = historyPage, loai = historyFilter) => {
      setLoading(true);
      try {
        const res = await layLichSuNhapXuat(pg, LIMIT_HISTORY, loai || undefined);
        setLichSu(res.data || []);
        setHistoryTotal(res.meta?.totalItems ?? 0);
        setHistoryTotalPages(res.meta?.totalPages ?? 1);
        setHistoryPage(res.meta?.currentPage ?? pg);
      } catch (e) {
        setErr(getErrorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [historyPage, historyFilter]
  );

  const fetchNpps = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await layDanhSachNhaPhanPhoi();
      setNpps(res.data || []);
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDichVus = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await layDanhSachDichVu(1, 100);
      setDichVus(res.data || []);
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMappings = React.useCallback(async (dichVuId: number) => {
    setLoading(true);
    try {
      const res = await layMappingTheoDichVu(dichVuId);
      setMappings(res.data || []);
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchHangHoaForMapping = React.useCallback(async () => {
    try {
      const res = await layDanhSachHangHoa(1, 500, "");
      const items = (res.data || []).filter((h) => h.LOAI_HANG === 2 || h.LOAI_HANG === 3);
      setHangHoaMappingOptions(items);
    } catch {
      setHangHoaMappingOptions([]);
    }
  }, []);

  React.useEffect(() => {
    if (activeTab === "kho") fetchHangHoa(page, q, loaiHangFilter);
    else if (activeTab === "lichsu") fetchLichSu(historyPage);
    else if (activeTab === "npp") fetchNpps();
    else if (activeTab === "dinhmuc") {
      fetchDichVus();
      fetchHangHoaForMapping();
    }
  }, [
    activeTab,
    page,
    historyPage,
    historyFilter,
    loaiHangFilter,
    fetchHangHoa,
    fetchLichSu,
    fetchNpps,
    fetchDichVus,
    fetchHangHoaForMapping,
  ]);

  React.useEffect(() => {
    if (activeTab === "kho" && npps.length === 0) {
      layDanhSachNhaPhanPhoi()
        .then((res) => setNpps(res.data || []))
        .catch(() => { });
    }
  }, [activeTab, npps.length]);

  React.useEffect(() => {
    if (selectedDichVuId !== "") fetchMappings(selectedDichVuId as number);
    else setMappings([]);
  }, [selectedDichVuId, fetchMappings]);

  React.useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(null), 3200);
    return () => clearTimeout(t);
  }, [success]);

  function onSearch() {
    setPage(1);
    fetchHangHoa(1, q.trim(), loaiHangFilter);
  }

  function onRefresh() {
    setErr(null);
    setSuccess(null);
    if (activeTab === "kho") {
      setQ("");
      setPage(1);
      setLoaiHangFilter("");
      fetchHangHoa(1, "", "");
    } else if (activeTab === "npp") fetchNpps();
    else if (activeTab === "dinhmuc" && selectedDichVuId) fetchMappings(selectedDichVuId as number);
    else if (activeTab === "lichsu") fetchLichSu(historyPage);
  }

  function setLoaiFilter(v: LoaiHangHoaType | "") {
    setLoaiHangFilter(v);
    setPage(1);
    fetchHangHoa(1, q.trim(), v);
  }

  async function handleDeleteHangHoa() {
    if (!confirmDelete?.ID) return;
    setMutating(true);
    try {
      await xoaHangHoa(confirmDelete.ID);
      setSuccess("Đã xóa hàng hóa.");
      setConfirmDelete(null);
      await fetchHangHoa(page, q.trim(), loaiHangFilter);
    } catch (e) {
      setErr(getErrorMessage(e));
      setConfirmDelete(null);
    } finally {
      setMutating(false);
    }
  }

  async function submitNppForm(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!nppForm.TEN_NHA_PHAN_PHOI.trim()) {
      setErr("Vui lòng nhập tên nhà phân phối.");
      return;
    }
    setMutating(true);
    try {
      const payload = {
        TEN_NHA_PHAN_PHOI: nppForm.TEN_NHA_PHAN_PHOI.trim(),
        SO_DIEN_THOAI: nppForm.SO_DIEN_THOAI.trim(),
        DIA_CHI: nppForm.DIA_CHI.trim(),
        GHI_CHU: nppForm.GHI_CHU.trim(),
      };
      if (nppMode === "create") {
        await taoNhaPhanPhoi(payload);
        setSuccess("Đã thêm nhà phân phối.");
      } else if (nppForm.ID) {
        await capNhatNhaPhanPhoi(nppForm.ID, payload);
        setSuccess("Đã cập nhật nhà phân phối.");
      }
      setIsNppModalOpen(false);
      await fetchNpps();
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setMutating(false);
    }
  }

  async function handleDeleteNpp() {
    if (!confirmDeleteNpp?.ID) return;
    setMutating(true);
    try {
      await xoaNhaPhanPhoi(confirmDeleteNpp.ID);
      setSuccess("Đã xóa nhà phân phối.");
      setConfirmDeleteNpp(null);
      await fetchNpps();
    } catch (e) {
      setErr(getErrorMessage(e));
      setConfirmDeleteNpp(null);
    } finally {
      setMutating(false);
    }
  }

  async function openNppHangHoa(npp: NhaPhanPhoi) {
    if (!npp.ID) return;
    setNppVatTuModalOpen(true);
    setLoading(true);
    try {
      const res = await layHangHoaTheoNpp(npp.ID);
      setNppVatTus(res.data || []);
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  async function submitMapping(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const hhId = Number(mappingForm.HANG_HOA_ID);
    const sl = Number(mappingForm.SO_LUONG_SU_DUNG);
    if (!hhId) {
      setErr("Chọn hàng hóa.");
      return;
    }
    if (!sl || sl <= 0) {
      setErr("Số lượng sử dụng phải lớn hơn 0.");
      return;
    }
    setMutating(true);
    try {
      await taoMapping({
        DICH_VU_ID: selectedDichVuId as number,
        HANG_HOA_ID: hhId,
        SO_LUONG_SU_DUNG: sl,
      });
      setSuccess("Đã thêm định mức.");
      setIsMappingModalOpen(false);
      await fetchMappings(selectedDichVuId as number);
      await fetchHangHoaForMapping();
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setMutating(false);
    }
  }

  async function handleDeleteMapping() {
    if (!confirmDeleteMapping?.ID) return;
    setMutating(true);
    try {
      await xoaMapping(confirmDeleteMapping.ID);
      setSuccess("Đã xóa định mức.");
      setConfirmDeleteMapping(null);
      await fetchMappings(selectedDichVuId as number);
    } catch (e) {
      setErr(getErrorMessage(e));
      setConfirmDeleteMapping(null);
    } finally {
      setMutating(false);
    }
  }

  const tabBtn = (id: TabId, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      onClick={() => setActiveTab(id)}
      className={`${styles["kh-btn"]} ${activeTab === id ? styles["kh-btn-primary"] : styles["kh-btn-soft"]}`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className={styles["kh-page"]}>
      <header className={styles["kh-header"]}>
        <div>
          <p className={styles["kh-muted"]} style={{ fontSize: "14px", fontWeight: 600 }}>SpaNew · Quản trị</p>
          <h1 className={styles["kh-title"]}>Kho hàng hóa</h1>
          <p className={styles["kh-muted"]} style={{ marginTop: "8px" }}>
            Theo dõi tồn kho, giá vốn — lọc theo loại hàng, chỉnh sửa và nhập kho có lịch sử.
          </p>
        </div>
      </header>

      <div className={styles["kh-section"]}>
        <div className={styles["kh-flat"]}>

          {/* Tabs header */}
          <div className={styles["kh-toolbar"]} style={{ padding: "16px 24px 0", margin: 0, borderBottom: "1px solid rgba(16, 24, 40, 0.08)" }}>
            <div className={styles["kh-toolbar-left"]}>
              {tabBtn("kho", "Danh mục", <Package size={16} />)}
              {tabBtn("npp", "Nhà phân phối", <Truck size={16} />)}
              {tabBtn("dinhmuc", "Định mức dịch vụ", <Settings2 size={16} />)}
              {tabBtn("lichsu", "Lịch sử nhập / xuất", <History size={16} />)}
            </div>
          </div>

          <div style={{ padding: "24px" }}>
            {err && (
              <div className={styles["kh-alert"]}>
                {err}
              </div>
            )}
            {success && (
              <div
                className={styles["kh-alert"]}
                style={{ color: "#027a48", background: "rgba(2, 122, 72, 0.08)", borderColor: "rgba(2, 122, 72, 0.18)" }}
              >
                {success}
              </div>
            )}

            {/* TAB: KHO HÀNG HÓA */}
            {activeTab === "kho" && (
              <>
                <div className={styles["kh-toolbar"]}>
                  <div className={styles["kh-toolbar-left"]}>
                    <button
                      type="button"
                      onClick={() => {
                        setFormMode("create");
                        setFormItem(null);
                        setFormModalOpen(true);
                        setErr(null);
                      }}
                      className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                    >
                      + Thêm hàng hóa
                    </button>
                    <button
                      type="button"
                      onClick={onRefresh}
                      disabled={loading || mutating}
                      className={`${styles["kh-btn"]} ${styles["kh-btn-action"]} ${styles["kh-btn-icon"]}`}
                      title="Làm mới"
                    >
                      <RotateCcw size={18} />
                    </button>
                  </div>

                  <div className={styles["kh-toolbar-right"]}>
                    <div className={styles["kh-search"]}>
                      {FILTER_TABS.map((t) => (
                        <button
                          key={String(t.value)}
                          type="button"
                          onClick={() => setLoaiFilter(t.value)}
                          className={`${styles["kh-btn"]} ${loaiHangFilter === t.value ? styles["kh-btn-action"] : styles["kh-btn-soft"]}`}
                        >
                          {t.label}
                        </button>
                      ))}
                      <input
                        className={styles["kh-input"]}
                        placeholder="Tìm mã, tên..."
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && onSearch()}
                        style={{ width: "240px", marginLeft: "12px" }}
                      />
                      <button
                        type="button"
                        onClick={onSearch}
                        className={`${styles["kh-btn"]} ${styles["kh-btn-action"]}`}
                      >
                        Tìm
                      </button>
                    </div>
                  </div>
                </div>

                <div className={styles["kh-table-wrap"]}>
                  <div className={styles["kh-table-scroll"]}>
                    <table className={styles["kh-table"]}>
                      <thead>
                        <tr>
                          <th className={styles["col-ma"]}>Mã hàng</th>
                          <th className={styles["col-ten"]}>Tên hàng</th>
                          <th>Hình ảnh</th>
                          <th>Loại hàng</th>
                          <th style={{ textAlign: "right" }}>Tồn kho</th>
                          <th style={{ textAlign: "right" }}>Giá nhập</th>
                          <th style={{ textAlign: "right" }}>Giá bán</th>
                          <th className={styles["col-actions"]}>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loading ? (
                          <tr>
                            <td colSpan={8} className={styles["kh-empty"]}>
                              Đang tải…
                            </td>
                          </tr>
                        ) : ds.length === 0 ? (
                          <tr>
                            <td colSpan={8} className={styles["kh-empty"]}>
                              Không có hàng hóa phù hợp.
                            </td>
                          </tr>
                        ) : (
                          ds.map((item) => {
                            const low = item.SO_LUONG_TON < item.MUC_TOI_THIEU;
                            const imgUrl = getImageUrl(item.HINH_ANH);
                            return (
                              <tr key={item.ID}>
                                <td className={styles["col-ma"]} style={{ fontFamily: "monospace", fontSize: "12px" }}>
                                  {item.MA_HANG}
                                </td>
                                <td className={styles["col-ten"]}>
                                  <div className={styles["kh-strong"]}>{item.TEN_HANG}</div>
                                  <div className={styles["kh-muted"]} style={{ fontSize: "12px" }}>{item.DON_VI_TINH}</div>
                                </td>
                                <td>
                                  <div style={{ width: "40px", height: "40px", borderRadius: "8px", overflow: "hidden", border: "1px solid #eaecf0", background: "#f9fafb", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    {imgUrl ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img src={imgUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                    ) : (
                                      <span className={styles["kh-muted"]} style={{ fontSize: "10px" }}>—</span>
                                    )}
                                  </div>
                                </td>
                                <td>
                                  <LoaiHangBadge loai={item.LOAI_HANG} />
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  <span className={styles["kh-strong"]}>{item.SO_LUONG_TON}</span>
                                  {low && (
                                    <div style={{ marginTop: "4px", display: "inline-flex", alignItems: "center", gap: "4px", background: "rgba(247, 144, 9, 0.08)", color: "#b54708", padding: "2px 6px", borderRadius: "4px", fontSize: "11px", fontWeight: 700 }}>
                                      <AlertTriangle size={12} /> Dưới min ({item.MUC_TOI_THIEU})
                                    </div>
                                  )}
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  {formatCurrency(item.GIA_NHAP)}
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  {item.LOAI_HANG === LoaiHangHoa.TIEU_HAO ? (
                                    <span className={styles["kh-muted"]}>—</span>
                                  ) : (
                                    formatCurrency(item.GIA_BAN)
                                  )}
                                </td>
                                <td className={styles["col-actions"]}>
                                  <div className={styles["kh-inline-actions"]}>
                                    <button
                                      type="button"
                                      title="Sửa / nhập kho"
                                      onClick={() => {
                                        setFormMode("edit");
                                        setFormItem(item);
                                        setFormModalOpen(true);
                                        setErr(null);
                                      }}
                                      className={`${styles["kh-icon-action"]} ${styles["kh-icon-edit"]}`}
                                    >
                                      <Pencil size={16} />
                                    </button>
                                    <button
                                      type="button"
                                      title="Xóa"
                                      onClick={() => setConfirmDelete(item)}
                                      className={`${styles["kh-icon-action"]} ${styles["kh-icon-delete"]}`}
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
                    Tổng <strong className={styles["kh-strong"]}>{totalItems}</strong> mặt hàng
                  </div>
                  <div className={styles["kh-pagination-controls"]}>
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className={styles["kh-page-btn"]}
                    >
                      Trước
                    </button>
                    <span className={styles["kh-page-dots"]}>
                      {page} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className={styles["kh-page-btn"]}
                    >
                      Sau
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* TAB: NHÀ PHÂN PHỐI */}
            {activeTab === "npp" && (
              <>
                <div className={styles["kh-toolbar"]}>
                  <div className={styles["kh-toolbar-left"]}>
                    <button
                      type="button"
                      onClick={() => {
                        setNppMode("create");
                        setNppForm({
                          ID: undefined,
                          TEN_NHA_PHAN_PHOI: "",
                          SO_DIEN_THOAI: "",
                          DIA_CHI: "",
                          GHI_CHU: "",
                        });
                        setIsNppModalOpen(true);
                        setErr(null);
                      }}
                      className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                    >
                      + Thêm nhà phân phối
                    </button>
                    <button
                      type="button"
                      onClick={onRefresh}
                      className={`${styles["kh-btn"]} ${styles["kh-btn-action"]} ${styles["kh-btn-icon"]}`}
                    >
                      <RotateCcw size={18} />
                    </button>
                  </div>
                </div>

                <div className={styles["kh-table-wrap"]}>
                  <div className={styles["kh-table-scroll"]}>
                    <table className={styles["kh-table"]}>
                      <thead>
                        <tr>
                          <th className={styles["col-ten"]}>Tên NPP</th>
                          <th className={styles["col-sdt"]}>Điện thoại</th>
                          <th className={styles["col-dia-chi"]}>Địa chỉ</th>
                          <th className={styles["col-actions"]}>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loading ? (
                          <tr>
                            <td colSpan={4} className={styles["kh-empty"]}>
                              Đang tải…
                            </td>
                          </tr>
                        ) : npps.length === 0 ? (
                          <tr>
                            <td colSpan={4} className={styles["kh-empty"]}>
                              Chưa có nhà phân phối.
                            </td>
                          </tr>
                        ) : (
                          npps.map((item) => (
                            <tr key={item.ID}>
                              <td className={styles["kh-strong"]}>{item.TEN_NHA_PHAN_PHOI}</td>
                              <td className={styles["kh-muted"]}>{item.SO_DIEN_THOAI || "—"}</td>
                              <td className={styles["kh-muted"]}>{item.DIA_CHI || "—"}</td>
                              <td className={styles["col-actions"]}>
                                <div className={styles["kh-inline-actions"]}>
                                  <button
                                    type="button"
                                    className={styles["kh-icon-action"]}
                                    title="Hàng từ NPP"
                                    onClick={() => openNppHangHoa(item)}
                                  >
                                    <Package size={16} className={styles["kh-muted"]} />
                                  </button>
                                  <button
                                    type="button"
                                    className={`${styles["kh-icon-action"]} ${styles["kh-icon-edit"]}`}
                                    onClick={() => {
                                      setNppMode("edit");
                                      setNppForm({
                                        ID: item.ID,
                                        TEN_NHA_PHAN_PHOI: item.TEN_NHA_PHAN_PHOI,
                                        SO_DIEN_THOAI: item.SO_DIEN_THOAI || "",
                                        DIA_CHI: item.DIA_CHI || "",
                                        GHI_CHU: item.GHI_CHU || "",
                                      });
                                      setIsNppModalOpen(true);
                                      setErr(null);
                                    }}
                                  >
                                    <Pencil size={16} />
                                  </button>
                                  <button
                                    type="button"
                                    className={`${styles["kh-icon-action"]} ${styles["kh-icon-delete"]}`}
                                    onClick={() => setConfirmDeleteNpp(item)}
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* TAB: ĐỊNH MỨC DỊCH VỤ */}
            {activeTab === "dinhmuc" && (
              <>
                <div className={styles["kh-toolbar"]}>
                  <div className={styles["kh-toolbar-left"]}>
                    <div className={styles["kh-field"]} style={{ display: "flex", alignItems: "center", gap: "12px", margin: 0 }}>
                      <label style={{ margin: 0 }}>Dịch vụ:</label>
                      <select
                        className={styles["kh-input"]}
                        style={{ width: "300px" }}
                        value={selectedDichVuId}
                        onChange={(e) => setSelectedDichVuId(e.target.value ? Number(e.target.value) : "")}
                      >
                        <option value="">— Chọn dịch vụ —</option>
                        {dichVus.map((dv) => (
                          <option key={dv.ID} value={dv.ID}>
                            {dv.TEN_DICH_VU}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className={styles["kh-toolbar-right"]}>
                    {selectedDichVuId !== "" && (
                      <button
                        type="button"
                        onClick={() => {
                          setMappingForm({ HANG_HOA_ID: "", SO_LUONG_SU_DUNG: "" });
                          setIsMappingModalOpen(true);
                          setErr(null);
                        }}
                        className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                      >
                        + Thêm vật tư
                      </button>
                    )}
                  </div>
                </div>

                {selectedDichVuId === "" ? (
                  <div className={styles["kh-empty"]} style={{ border: "1px dashed rgba(16,24,40,0.2)", borderRadius: "8px", padding: "64px 24px" }}>
                    Chọn dịch vụ để xem định mức tiêu hao.
                  </div>
                ) : (
                  <div className={styles["kh-table-wrap"]}>
                    <div className={styles["kh-table-scroll"]}>
                      <table className={styles["kh-table"]}>
                        <thead>
                          <tr>
                            <th>Vật tư</th>
                            <th>Định mức / lần</th>
                            <th className={styles["col-actions"]}>Xóa</th>
                          </tr>
                        </thead>
                        <tbody>
                          {loading ? (
                            <tr>
                              <td colSpan={3} className={styles["kh-empty"]}>
                                Đang tải…
                              </td>
                            </tr>
                          ) : mappings.length === 0 ? (
                            <tr>
                              <td colSpan={3} className={styles["kh-empty"]}>
                                Chưa có định mức.
                              </td>
                            </tr>
                          ) : (
                            mappings.map((m) => (
                              <tr key={m.ID}>
                                <td className={styles["kh-strong"]}>{m.HANG_HOA?.TEN_HANG}</td>
                                <td>
                                  {m.SO_LUONG_SU_DUNG} {m.HANG_HOA?.DON_VI_TINH}
                                </td>
                                <td className={styles["col-actions"]}>
                                  <div className={styles["kh-inline-actions"]}>
                                    <button
                                      type="button"
                                      className={`${styles["kh-icon-action"]} ${styles["kh-icon-delete"]}`}
                                      onClick={() => setConfirmDeleteMapping(m)}
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* TAB: LỊCH SỬ NHẬP XUẤT */}
            {activeTab === "lichsu" && (
              <>
                <div className={styles["kh-toolbar"]}>
                  <div className={styles["kh-toolbar-left"]}>
                    {(["", "NHAP", "XUAT"] as const).map((f) => (
                      <button
                        key={f || "all"}
                        type="button"
                        onClick={() => {
                          setHistoryFilter(f);
                          setHistoryPage(1);
                        }}
                        className={`${styles["kh-btn"]} ${historyFilter === f ? styles["kh-btn-primary"] : styles["kh-btn-soft"]}`}
                      >
                        {f === "" ? "Tất cả" : f === "NHAP" ? "Nhập kho" : "Xuất kho"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles["kh-table-wrap"]}>
                  <div className={styles["kh-table-scroll"]}>
                    <table className={styles["kh-table"]}>
                      <thead>
                        <tr>
                          <th className={styles["col-ma"]}>Mã</th>
                          <th className={styles["col-ten"]}>Tên hàng</th>
                          <th>Thời gian</th>
                          <th>Loại</th>
                          <th style={{ textAlign: "right" }}>SL</th>
                          <th>Người thực hiện</th>
                          <th>Ghi chú</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loading ? (
                          <tr>
                            <td colSpan={7} className={styles["kh-empty"]}>
                              Đang tải…
                            </td>
                          </tr>
                        ) : lichSu.length === 0 ? (
                          <tr>
                            <td colSpan={7} className={styles["kh-empty"]}>
                              Chưa có giao dịch.
                            </td>
                          </tr>
                        ) : (
                          lichSu.map((ls) => (
                            <tr key={ls.ID}>
                              <td className={styles["kh-muted"]} style={{ fontFamily: "monospace", fontSize: "12px" }}>{ls.HANG_HOA?.MA_HANG}</td>
                              <td className={styles["kh-strong"]}>{ls.HANG_HOA?.TEN_HANG}</td>
                              <td className={styles["kh-muted"]}>{formatDate(ls.CREATED_AT)}</td>
                              <td>
                                <span className={`${styles["kh-badge"]} ${ls.LOAI === "NHAP" ? styles["kh-badge--confirmed"] : styles["kh-badge--cancel"]}`}>
                                  {ls.LOAI === "NHAP" ? "Nhập" : "Xuất"}
                                </span>
                              </td>
                              <td style={{ textAlign: "right", color: ls.LOAI === "NHAP" ? "#027a48" : "#b42318", fontWeight: 700 }}>
                                {ls.LOAI === "NHAP" ? "+" : "−"}
                                {ls.SO_LUONG}
                              </td>
                              <td className={styles["kh-muted"]}>{ls.NGUOI_THUC_HIEN || "—"}</td>
                              <td className={styles["kh-muted"]} title={ls.GHI_CHU || ""}>
                                {ls.GHI_CHU || "—"}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className={styles["kh-pagination"]}>
                  <div className={styles["kh-pagination-summary"]}>
                    Tổng <strong className={styles["kh-strong"]}>{historyTotal}</strong> giao dịch
                  </div>
                  <div className={styles["kh-pagination-controls"]}>
                    <button
                      type="button"
                      disabled={historyPage <= 1}
                      onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                      className={styles["kh-page-btn"]}
                    >
                      Trước
                    </button>
                    <span className={styles["kh-page-dots"]}>
                      {historyPage} / {historyTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={historyPage >= historyTotalPages}
                      onClick={() => setHistoryPage((p) => Math.min(historyTotalPages, p + 1))}
                      className={styles["kh-page-btn"]}
                    >
                      Sau
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* COMPONENT THÊM HÀNG HÓA BÊN NGOÀI (NẾU CÓ DÙNG CLASS RIÊNG) */}
      <HangHoaFormModal
        open={formModalOpen}
        mode={formMode}
        item={formItem}
        npps={npps}
        onClose={() => setFormModalOpen(false)}
        onSaved={() => {
          setSuccess(formMode === "create" ? "Đã thêm hàng hóa." : "Đã cập nhật.");
          fetchHangHoa(page, q.trim(), loaiHangFilter);
        }}
      />

      {/* MODAL: XOÁ HÀNG HÓA */}
      {confirmDelete && (
        <div
          className={styles["kh-modal-overlay"]}
          onMouseDown={(e) => e.target === e.currentTarget && setConfirmDelete(null)}
        >
          <div className={`${styles["kh-modal"]} ${styles["kh-confirm-modal"]}`}>
            <div className={styles["kh-confirm-body"]}>
              <h3 className={styles["kh-modal-title"]} style={{ marginBottom: "8px" }}>Xóa hàng hóa?</h3>
              <p className={styles["kh-confirm-text"]}>
                <strong className={styles["kh-strong"]}>{confirmDelete.TEN_HANG}</strong> sẽ bị xóa vĩnh viễn nếu không còn gắn dịch vụ.
              </p>
              <div className={styles["kh-modal-actions"]} style={{ marginTop: "24px" }}>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className={`${styles["kh-btn"]} ${styles["kh-btn-action"]}`}
                >
                  Huỷ
                </button>
                <button
                  type="button"
                  onClick={handleDeleteHangHoa}
                  disabled={mutating}
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                  style={{ background: "#ef4444", borderColor: "#ef4444" }}
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: THÊM / CẬP NHẬT NHÀ PHÂN PHỐI */}
      {isNppModalOpen && (
        <div
          className={styles["kh-modal-overlay"]}
          onMouseDown={(e) => e.target === e.currentTarget && setIsNppModalOpen(false)}
        >
          <div className={styles["kh-modal"]} style={{ maxWidth: "480px" }}>
            <div className={styles["kh-modal-header"]}>
              <h3 className={styles["kh-modal-title"]}>
                {nppMode === "create" ? "Thêm nhà phân phối" : "Cập nhật NPP"}
              </h3>
            </div>
            <form onSubmit={submitNppForm} className={styles["kh-form"]}>
              <div className={styles["kh-field"]}>
                <label>Tên *</label>
                <input
                  required
                  className={styles["kh-input"]}
                  value={nppForm.TEN_NHA_PHAN_PHOI}
                  onChange={(e) => setNppForm({ ...nppForm, TEN_NHA_PHAN_PHOI: e.target.value })}
                />
              </div>
              <div className={styles["kh-field"]} style={{ marginTop: "16px" }}>
                <label>Điện thoại</label>
                <input
                  className={styles["kh-input"]}
                  value={nppForm.SO_DIEN_THOAI}
                  onChange={(e) => setNppForm({ ...nppForm, SO_DIEN_THOAI: e.target.value })}
                />
              </div>
              <div className={styles["kh-field"]} style={{ marginTop: "16px" }}>
                <label>Địa chỉ</label>
                <input
                  className={styles["kh-input"]}
                  value={nppForm.DIA_CHI}
                  onChange={(e) => setNppForm({ ...nppForm, DIA_CHI: e.target.value })}
                />
              </div>
              <div className={styles["kh-field"]} style={{ marginTop: "16px" }}>
                <label>Ghi chú</label>
                <textarea
                  rows={2}
                  className={styles["kh-textarea"]}
                  value={nppForm.GHI_CHU}
                  onChange={(e) => setNppForm({ ...nppForm, GHI_CHU: e.target.value })}
                />
              </div>
              <div className={styles["kh-modal-actions"]} style={{ marginTop: "24px" }}>
                <button
                  type="button"
                  onClick={() => setIsNppModalOpen(false)}
                  className={`${styles["kh-btn"]} ${styles["kh-btn-action"]}`}
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={mutating}
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                >
                  Lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: XOÁ NHÀ PHÂN PHỐI */}
      {confirmDeleteNpp && (
        <div
          className={styles["kh-modal-overlay"]}
          onMouseDown={(e) => e.target === e.currentTarget && setConfirmDeleteNpp(null)}
        >
          <div className={`${styles["kh-modal"]} ${styles["kh-confirm-modal"]}`}>
            <div className={styles["kh-confirm-body"]}>
              <h3 className={styles["kh-modal-title"]} style={{ marginBottom: "8px" }}>Xóa nhà phân phối?</h3>
              <p className={styles["kh-confirm-text"]}>{confirmDeleteNpp.TEN_NHA_PHAN_PHOI}</p>
              <div className={styles["kh-modal-actions"]} style={{ marginTop: "24px" }}>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteNpp(null)}
                  className={`${styles["kh-btn"]} ${styles["kh-btn-action"]}`}
                >
                  Huỷ
                </button>
                <button
                  type="button"
                  onClick={handleDeleteNpp}
                  disabled={mutating}
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                  style={{ background: "#ef4444", borderColor: "#ef4444" }}
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DANH SÁCH VẬT TƯ TỪ NPP */}
      {nppVatTuModalOpen && (
        <div
          className={styles["kh-modal-overlay"]}
          onMouseDown={(e) => e.target === e.currentTarget && setNppVatTuModalOpen(false)}
        >
          <div className={styles["kh-modal"]} style={{ maxWidth: "540px" }}>
            <div className={styles["kh-modal-header"]}>
              <h3 className={styles["kh-modal-title"]}>Hàng từ nhà phân phối</h3>
            </div>
            <div className={styles["kh-form"]} style={{ padding: 0 }}>
              <table className={styles["kh-table"]}>
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Tên</th>
                    <th style={{ textAlign: "right" }}>Tồn</th>
                  </tr>
                </thead>
                <tbody>
                  {nppVatTus.length === 0 ? (
                    <tr>
                      <td colSpan={3} className={styles["kh-empty"]}>
                        Không có hàng.
                      </td>
                    </tr>
                  ) : (
                    nppVatTus.map((v) => (
                      <tr key={v.ID}>
                        <td className={styles["kh-muted"]} style={{ fontFamily: "monospace", fontSize: "12px" }}>{v.MA_HANG}</td>
                        <td className={styles["kh-strong"]}>{v.TEN_HANG}</td>
                        <td style={{ textAlign: "right" }}>
                          {v.SO_LUONG_TON} {v.DON_VI_TINH}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className={styles["kh-modal-actions"]} style={{ padding: "16px", borderTop: "1px solid rgba(16, 24, 40, 0.08)", margin: 0 }}>
              <button
                type="button"
                onClick={() => setNppVatTuModalOpen(false)}
                className={`${styles["kh-btn"]} ${styles["kh-btn-action"]}`}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: THÊM ĐỊNH MỨC DỊCH VỤ */}
      {isMappingModalOpen && (
        <div
          className={styles["kh-modal-overlay"]}
          onMouseDown={(e) => e.target === e.currentTarget && setIsMappingModalOpen(false)}
        >
          <div className={styles["kh-modal"]} style={{ maxWidth: "480px" }}>
            <div className={styles["kh-modal-header"]}>
              <h3 className={styles["kh-modal-title"]}>Thêm vật tư vào dịch vụ</h3>
            </div>
            <form onSubmit={submitMapping} className={styles["kh-form"]}>
              <div className={styles["kh-field"]}>
                <label>Hàng hóa *</label>
                <select
                  required
                  className={styles["kh-input"]}
                  value={mappingForm.HANG_HOA_ID}
                  onChange={(e) => setMappingForm({ ...mappingForm, HANG_HOA_ID: e.target.value })}
                >
                  <option value="">— Chọn —</option>
                  {hangHoaMappingOptions.map((h) => (
                    <option key={h.ID} value={h.ID}>
                      {h.TEN_HANG}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles["kh-field"]} style={{ marginTop: "16px" }}>
                <label>Số lượng / lần *</label>
                <input
                  type="number"
                  min={1}
                  required
                  className={styles["kh-input"]}
                  value={mappingForm.SO_LUONG_SU_DUNG}
                  onChange={(e) => setMappingForm({ ...mappingForm, SO_LUONG_SU_DUNG: e.target.value })}
                />
              </div>
              <div className={styles["kh-modal-actions"]} style={{ marginTop: "24px" }}>
                <button
                  type="button"
                  onClick={() => setIsMappingModalOpen(false)}
                  className={`${styles["kh-btn"]} ${styles["kh-btn-action"]}`}
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={mutating}
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                >
                  Lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: XOÁ ĐỊNH MỨC */}
      {confirmDeleteMapping && (
        <div
          className={styles["kh-modal-overlay"]}
          onMouseDown={(e) => e.target === e.currentTarget && setConfirmDeleteMapping(null)}
        >
          <div className={`${styles["kh-modal"]} ${styles["kh-confirm-modal"]}`}>
            <div className={styles["kh-confirm-body"]}>
              <h3 className={styles["kh-modal-title"]} style={{ marginBottom: "8px" }}>Xóa định mức?</h3>
              <p className={styles["kh-confirm-text"]}>{confirmDeleteMapping.HANG_HOA?.TEN_HANG}</p>
              <div className={styles["kh-modal-actions"]} style={{ marginTop: "24px" }}>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteMapping(null)}
                  className={`${styles["kh-btn"]} ${styles["kh-btn-action"]}`}
                >
                  Huỷ
                </button>
                <button
                  type="button"
                  onClick={handleDeleteMapping}
                  disabled={mutating}
                  className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
                  style={{ background: "#ef4444", borderColor: "#ef4444" }}
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}