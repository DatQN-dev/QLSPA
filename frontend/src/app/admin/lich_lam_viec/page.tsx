"use client";

import React, { useState, useEffect } from "react";
import { Calendar, dateFnsLocalizer, Views } from "react-big-calendar";
import { format, parse, startOfWeek, getDay } from "date-fns";
import { vi } from "date-fns/locale";
import {
  RotateCcw,
  X,
  User,
  Calendar as CalendarIcon,
  Clock,
  UserCheck,
  ClipboardList,
} from "lucide-react";
import "react-big-calendar/lib/css/react-big-calendar.css";

import { layDanhSachLichHen } from "src/app/services/lichHen.service";

const locales = { vi: vi };
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales,
});

export default function LichLamViecPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchAllEvents = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      let allEvents: any[] = [];

      try {
        const resLichHen = await layDanhSachLichHen(1, 1000, "");
        let listLichHen: any[] = [];
        if (Array.isArray(resLichHen)) listLichHen = resLichHen;
        else if (Array.isArray((resLichHen as any)?.data))
          listLichHen = (resLichHen as any).data;
        else if (Array.isArray((resLichHen as any)?.data?.data))
          listLichHen = (resLichHen as any).data.data;

        const formattedLichHen = listLichHen
          .filter((item: any) => {
            // Chỉ bỏ qua các lịch hẹn chưa phân nhân viên phụ trách
            if (item.NHAN_VIEN_ID === null || item.NHAN_VIEN_ID === undefined)
              return false;

            // 🚀 ĐÃ XÓA RÀO CẢN PHÂN QUYỀN "STAFF": Trả về true cho TẤT CẢ các lịch hẹn để ai cũng thấy
            return true;
          })
          .map((item: any) => {
            const pureDate = item.NGAY_HEN.substring(0, 10);
            return {
              id: `LH_${item.ID}`,
              title: `${item.NHAN_VIEN?.HO_TEN} ➔ ${item.KHACH_HANG?.HO_TEN}`,
              start: new Date(`${pureDate}T${item.GIO_BAT_DAU}`),
              end: new Date(`${pureDate}T${item.GIO_KET_THUC}`),
              resource: {
                trangThai: item.TRANG_THAI,
                loai: "LICH_HEN",
                nhanVien: item.NHAN_VIEN?.HO_TEN,
                khachHang: item.KHACH_HANG?.HO_TEN,
                dichVu: item.DICH_VU?.TEN_DICH_VU,
                ghiChu: item.GHI_CHU,
              },
            };
          });
        allEvents = [...formattedLichHen];
      } catch (e) {
        console.error(e);
      }

      setEvents(allEvents);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllEvents();
  }, []);

  const eventStyleGetter = (event: any) => {
    let backgroundColor = "#3b82f6";
    switch (event.resource?.trangThai) {
      case "COMPLETED":
        backgroundColor = "#10b981";
        break;
      case "CONFIRMED":
      case "DEPOSITED":
        backgroundColor = "#f59e0b";
        break;
      case "CANCELLED":
        backgroundColor = "#ef4444";
        break;
      default:
        backgroundColor = "#6366f1";
    }
    return {
      style: {
        backgroundColor,
        borderRadius: "4px",
        color: "white",
        border: "none",
        display: "block",
        padding: "2px 4px",
        fontSize: "13px",
      },
    };
  };

  const CustomToolbar = (toolbar: any) => {
    const label = () => {
      const date = format(toolbar.date, "MM/yyyy", { locale: vi });
      return (
        <span className="text-lg font-bold text-gray-800">Tháng {date}</span>
      );
    };

    return (
      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-2">
          <button
            onClick={() => toolbar.onNavigate("PREV")}
            className="px-3 py-1.5 bg-white border border-gray-400 text-gray-800 rounded hover:bg-gray-100 text-sm"
          >
            « Tháng trước
          </button>

          <button
            onClick={() => toolbar.onNavigate("TODAY")}
            className="px-3 py-1.5 bg-blue-50 border border-blue-400 text-blue-800 rounded hover:bg-blue-100 text-sm"
          >
            Hôm nay
          </button>

          <button
            onClick={() => toolbar.onNavigate("NEXT")}
            className="px-3 py-1.5 bg-white border border-gray-400 text-gray-800 rounded hover:bg-gray-100 text-sm"
          >
            Tháng sau »
          </button>
        </div>

        <div>{label()}</div>
      </div>
    );
  };

  return (
    <div
      className="bg-white p-6 shadow-sm border border-gray-300 relative min-h-[850px]"
      style={{ fontFamily: "'Times New Roman', Times, serif" }}
    >
      <div className="mb-6 flex justify-between items-end border-b border-gray-300 pb-2">
        <div>
          {/* 🚀 ĐÃ SỬA CÂU CHỮ HIỂN THỊ CHUNG CHO TOÀN BỘ HỆ THỐNG */}
          <h2 className="text-2xl font-bold text-gray-900">
            Lịch làm việc hệ thống
          </h2>
          <p className="text-gray-600 mt-1">
            Quản lý và theo dõi tiến độ phục vụ khách hàng của toàn bộ nhân viên
          </p>
        </div>

        <button
          onClick={fetchAllEvents}
          disabled={loading}
          className="flex items-center gap-2 bg-white border border-gray-400 text-gray-800 px-4 py-2 rounded hover:bg-gray-100"
        >
          <RotateCcw size={16} className={loading ? "animate-spin" : ""} />
          {loading ? "Đang tải..." : "Làm mới"}
        </button>
      </div>

      <div className="flex gap-4 mb-6 p-3 bg-gray-50 border border-gray-300 rounded">
        <span className="font-bold mr-2">Trạng thái:</span>
        <div className="flex items-center gap-1.5 text-sm">
          <span className="w-3 h-3 bg-[#6366f1] border border-gray-400"></span>{" "}
          Chờ xác nhận
        </div>
        <div className="flex items-center gap-1.5 text-sm">
          <span className="w-3 h-3 bg-[#f59e0b] border border-gray-400"></span>{" "}
          Đã đặt cọc
        </div>
        <div className="flex items-center gap-1.5 text-sm">
          <span className="w-3 h-3 bg-[#10b981] border border-gray-400"></span>{" "}
          Hoàn thành
        </div>
        <div className="flex items-center gap-1.5 text-sm">
          <span className="w-3 h-3 bg-[#ef4444] border border-gray-400"></span>{" "}
          Đã hủy
        </div>
      </div>

      <div className="calendar-wrapper" style={{ height: "650px" }}>
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          culture="vi"
          date={currentDate}
          onNavigate={(newDate) => setCurrentDate(newDate)}
          views={[Views.MONTH]}
          defaultView={Views.MONTH}
          components={{ toolbar: CustomToolbar }}
          eventPropGetter={eventStyleGetter}
          onSelectEvent={(e) => {
            setSelectedEvent(e);
            setIsModalOpen(true);
          }}
          className="border border-gray-300 rounded bg-white"
        />
      </div>

      {isModalOpen && selectedEvent && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/40 p-4">
          <div
            className="w-full max-w-md bg-white border border-gray-400 shadow-lg rounded"
            style={{ fontFamily: "'Times New Roman', Times, serif" }}
          >
            <div className="p-4 border-b border-gray-300 bg-gray-100 flex justify-between items-center">
              <h3 className="font-bold text-lg text-gray-900">
                Chi tiết Lịch hẹn
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="hover:text-red-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-base text-gray-800">
              <div className="flex items-center gap-3">
                <User size={18} className="text-gray-600" />
                <p>
                  <strong>Khách hàng:</strong>{" "}
                  {selectedEvent.resource.khachHang}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <UserCheck size={18} className="text-gray-600" />
                <p>
                  <strong>Nhân viên:</strong> {selectedEvent.resource.nhanVien}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <CalendarIcon size={18} className="text-gray-600" />
                <p>
                  <strong>Ngày hẹn:</strong>{" "}
                  {format(selectedEvent.start, "dd/MM/yyyy")}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Clock size={18} className="text-gray-600" />
                <p>
                  <strong>Thời gian:</strong>{" "}
                  {format(selectedEvent.start, "HH:mm")} -{" "}
                  {format(selectedEvent.end, "HH:mm")}
                </p>
              </div>

              <div className="flex items-start gap-3 pt-2 border-t border-gray-200">
                <ClipboardList size={18} className="text-gray-600 mt-1" />
                <div>
                  <p>
                    <strong>Dịch vụ:</strong>{" "}
                    {selectedEvent.resource.dichVu || "—"}
                  </p>
                  {selectedEvent.resource.ghiChu && (
                    <p className="mt-1 italic text-gray-600">
                      Ghi chú: {selectedEvent.resource.ghiChu}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-gray-300 bg-gray-50 flex justify-end">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 border border-gray-400 bg-white hover:bg-gray-100 text-gray-800 rounded"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .rbc-calendar { font-family: 'Times New Roman', Times, serif; }
        .rbc-header { padding: 8px 0; font-weight: bold; color: #333; background-color: #f9fafb; border-bottom: 1px solid #d1d5db; }
        .rbc-month-view { border: none; }
        .rbc-day-bg { border-left: 1px solid #e5e7eb; border-bottom: 1px solid #e5e7eb; }
        .rbc-month-row { border-top: 1px solid #e5e7eb; }
        .rbc-date-cell { padding: 4px 8px; font-weight: normal; color: #333; }
        .rbc-off-range-bg { background-color: #f9fafb; }
        .rbc-event { border: 1px solid rgba(0,0,0,0.1); margin-top: 2px; border-radius: 2px !important; }
        .rbc-today { background-color: #f0f9ff !important; }
      `,
        }}
      />
    </div>
  );
}
