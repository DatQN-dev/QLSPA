"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styles from "./dashboard.module.css";

import { fetchDashboardOverview } from "src/app/services/dashboard.service";
import {
  DashboardOverviewResponse,
  LowStockProduct,
  RevenueBlock,
} from "src/app/types/dashboard";

function getTodayString(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.round(value));
}

function formatCurrencyVND(value: number): string {
  return `${formatCurrency(value)} VNĐ`;
}

function formatDisplayDate(dateString?: string): string {
  if (!dateString) return "--/--/----";
  const [year, month, day] = dateString.split("-");
  if (!year || !month || !day) return dateString;
  return `${day}/${month}/${year}`;
}

function formatExpiryDate(dateString: string | null): string {
  if (!dateString) return "Không có";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Không có";

  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();

  return `${dd}/${mm}/${yyyy}`;
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function getCompletionPercent(block?: RevenueBlock): number {
  if (!block || (block.tongDoanhThu ?? 0) <= 0) return 0;
  return clampPercent(
    ((block.daHoanThanh ?? 0) / (block.tongDoanhThu ?? 0)) * 100,
  );
}

function getStockClass(stock: number): string {
  if (stock <= 3) return styles.stockDanger;
  if (stock <= 10) return styles.stockWarning;
  return styles.stockNormal;
}

function useCountUp(
  target: number,
  duration = 1400,
  resetKey?: string | number,
) {
  const [value, setValue] = useState(0);
  const previousTargetRef = useRef(0);

  useEffect(() => {
    const startValue = previousTargetRef.current;
    const endValue = Number.isFinite(target) ? target : 0;
    let frameId = 0;
    let startTime: number | null = null;

    const animate = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      const nextValue = startValue + (endValue - startValue) * eased;

      setValue(nextValue);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(animate);
      } else {
        previousTargetRef.current = endValue;
      }
    };

    frameId = window.requestAnimationFrame(animate);

    return () => window.cancelAnimationFrame(frameId);
  }, [target, duration, resetKey]);

  return value;
}

function useAnimatedPercent(
  target: number,
  duration = 1400,
  resetKey?: string | number,
) {
  return useCountUp(clampPercent(target), duration, resetKey);
}

function AnimatedNumber({
  value,
  duration = 1400,
  resetKey,
  formatter,
  className,
}: {
  value: number;
  duration?: number;
  resetKey?: string | number;
  formatter: (value: number) => string;
  className?: string;
}) {
  const animatedValue = useCountUp(value, duration, resetKey);
  return <span className={className}>{formatter(animatedValue)}</span>;
}

function AnimatedPercent({
  value,
  duration = 1400,
  resetKey,
  className,
  suffix = "%",
}: {
  value: number;
  duration?: number;
  resetKey?: string | number;
  className?: string;
  suffix?: string;
}) {
  const animatedValue = useAnimatedPercent(value, duration, resetKey);
  return (
    <span className={className}>{`${Math.round(animatedValue)}${suffix}`}</span>
  );
}

function RevenueSummaryCard({
  title,
  block,
  animateKey,
}: {
  title: string;
  block?: RevenueBlock;
  animateKey: string;
}) {
  return (
    <section className={styles.card}>
      <div className={styles.cardGlow} />
      <p className={styles.cardLabel}>{title}</p>
      <h3 className={styles.cardValue}>
        <AnimatedNumber
          value={block?.tongDoanhThu ?? 0}
          duration={1200}
          resetKey={`${animateKey}-total`}
          formatter={formatCurrencyVND}
        />
      </h3>

      <div className={styles.subInfo}>
        <span className={styles.subLabel}>Đang chờ:</span>
        <span className={styles.subValueMuted}>
          <AnimatedNumber
            value={block?.dangCho ?? 0}
            duration={1250}
            resetKey={`${animateKey}-pending`}
            formatter={formatCurrencyVND}
          />
        </span>
      </div>

      <div className={styles.subInfo}>
        <span className={styles.subLabelSuccess}>Đã hoàn thành:</span>
        <span className={styles.subValueSuccess}>
          <AnimatedNumber
            value={block?.daHoanThanh ?? 0}
            duration={1300}
            resetKey={`${animateKey}-done`}
            formatter={formatCurrencyVND}
          />
        </span>
      </div>
    </section>
  );
}

function MiniMetricCard({
  title,
  value,
  metaRows,
  tone = "default",
  animateKey,
}: {
  title: string;
  value: number | string;
  metaRows: Array<{
    label: string;
    value: number | string;
    tone?: "default" | "success" | "danger";
    isCurrency?: boolean;
    suffix?: string;
  }>;
  tone?: "default" | "danger";
  animateKey: string;
}) {
  return (
    <section className={styles.card}>
      <div className={styles.cardGlow} />
      <p className={styles.cardLabel}>{title}</p>
      <h3
        className={
          tone === "danger" ? styles.cardValueDanger : styles.cardValue
        }
      >
        {typeof value === "number" ? (
          <AnimatedNumber
            value={value}
            duration={1200}
            resetKey={`${animateKey}-${title}`}
            formatter={formatCurrencyVND}
          />
        ) : (
          value
        )}
      </h3>

      <div className={styles.metaList}>
        {metaRows.map((row, index) => (
          <div className={styles.subInfo} key={`${row.label}-${index}`}>
            <span
              className={
                row.tone === "success"
                  ? styles.subLabelSuccess
                  : row.tone === "danger"
                    ? styles.subLabelDanger
                    : styles.subLabel
              }
            >
              {row.label}
            </span>
            <span
              className={
                row.tone === "success"
                  ? styles.subValueSuccess
                  : row.tone === "danger"
                    ? styles.subValueDanger
                    : styles.subValueMuted
              }
            >
              {typeof row.value === "number" ? (
                <AnimatedNumber
                  value={row.value}
                  duration={1200 + index * 100}
                  resetKey={`${animateKey}-${row.label}`}
                  formatter={(animated) =>
                    row.isCurrency
                      ? formatCurrencyVND(animated)
                      : `${Math.round(animated)}${row.suffix ?? ""}`
                  }
                />
              ) : (
                row.value
              )}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function InsightProgress({
  label,
  value,
  percent,
  helper,
  animateKey,
}: {
  label: string;
  value: string;
  percent: number;
  helper: string;
  animateKey: string;
}) {
  const animatedPercent = useAnimatedPercent(percent, 1300, animateKey);

  return (
    <div className={styles.insightItem}>
      <div className={styles.insightTop}>
        <div>
          <p className={styles.insightLabel}>{label}</p>
          <p className={styles.insightHelper}>{helper}</p>
        </div>
        <div className={styles.insightValueWrap}>
          <span className={styles.insightValue}>{value}</span>
          <span className={styles.insightPercent}>
            {Math.round(animatedPercent)}%
          </span>
        </div>
      </div>

      <div className={styles.progressTrack}>
        <div
          className={styles.progressFill}
          style={{ width: `${clampPercent(animatedPercent)}%` }}
        />
      </div>
    </div>
  );
}

function QuickStats({
  totalTransactions,
  totalPayment,
  lowestStockText,
  animateKey,
}: {
  totalTransactions: number;
  totalPayment: number;
  lowestStockText: string;
  animateKey: string;
}) {
  return (
    <div className={styles.quickStatsGrid}>
      <div className={styles.quickStatItem}>
        <span className={styles.quickStatLabel}>Tổng giao dịch</span>
        <strong className={styles.quickStatValue}>
          <AnimatedNumber
            value={totalTransactions}
            duration={1300}
            resetKey={`${animateKey}-transactions`}
            formatter={(value) => `${Math.round(value)} lượt`}
          />
        </strong>
      </div>

      <div className={styles.quickStatItem}>
        <span className={styles.quickStatLabel}>Thanh toán hôm nay</span>
        <strong className={styles.quickStatValue}>
          <AnimatedNumber
            value={totalPayment}
            duration={1300}
            resetKey={`${animateKey}-payment`}
            formatter={formatCurrencyVND}
          />
        </strong>
      </div>

      <div className={styles.quickStatItem}>
        <span className={styles.quickStatLabel}>Tồn kho thấp nhất</span>
        <strong className={styles.quickStatValue}>{lowestStockText}</strong>
      </div>
    </div>
  );
}

function SummaryBoxes({
  totalRevenue,
  completionPercent,
  cashPercent,
  bankPercent,
  appointmentConfirmed,
  appointmentTotal,
  appointmentConfirmedPercent,
  criticalCount,
  warningCount,
  animateKey,
}: {
  totalRevenue: number;
  completionPercent: number;
  cashPercent: number;
  bankPercent: number;
  appointmentConfirmed: number;
  appointmentTotal: number;
  appointmentConfirmedPercent: number;
  criticalCount: number;
  warningCount: number;
  animateKey: string;
}) {
  return (
    <div className={styles.summaryGrid}>
      <div className={styles.summaryBox}>
        <span className={styles.summaryTitle}>Doanh thu ngày chọn</span>
        <strong className={styles.summaryValue}>
          <AnimatedNumber
            value={totalRevenue}
            duration={1450}
            resetKey={`${animateKey}-revenue`}
            formatter={formatCurrencyVND}
          />
        </strong>
        <p className={styles.summaryText}>
          Hoàn thành{" "}
          <AnimatedPercent
            value={completionPercent}
            duration={1450}
            resetKey={`${animateKey}-completion`}
          />{" "}
          doanh thu.
        </p>
      </div>

      <div className={styles.summaryBox}>
        <span className={styles.summaryTitle}>Phương thức thanh toán</span>
        <strong className={styles.summaryValue}>
          <AnimatedPercent
            value={cashPercent}
            duration={1450}
            resetKey={`${animateKey}-cash`}
          />{" "}
          tiền mặt
        </strong>
        <p className={styles.summaryText}>
          Chuyển khoản chiếm{" "}
          <AnimatedPercent
            value={bankPercent}
            duration={1450}
            resetKey={`${animateKey}-bank`}
          />{" "}
          còn lại.
        </p>
      </div>

      <div className={styles.summaryBox}>
        <span className={styles.summaryTitle}>Xử lý lịch hẹn</span>
        <strong className={styles.summaryValue}>
          <AnimatedNumber
            value={appointmentConfirmed}
            duration={1400}
            resetKey={`${animateKey}-confirmed`}
            formatter={(value) => `${Math.round(value)}`}
          />
          /
          <AnimatedNumber
            value={appointmentTotal}
            duration={1400}
            resetKey={`${animateKey}-total`}
            formatter={(value) => `${Math.round(value)}`}
          />{" "}
          lượt
        </strong>
        <p className={styles.summaryText}>
          Đã xác nhận{" "}
          <AnimatedPercent
            value={appointmentConfirmedPercent}
            duration={1400}
            resetKey={`${animateKey}-confirmed-percent`}
          />{" "}
          lịch hẹn.
        </p>
      </div>

      <div className={styles.summaryBox}>
        <span className={styles.summaryTitle}>Cảnh báo kho</span>
        <strong className={styles.summaryValue}>
          <AnimatedNumber
            value={criticalCount}
            duration={1400}
            resetKey={`${animateKey}-critical`}
            formatter={(value) => `${Math.round(value)} sản phẩm nguy cấp`}
          />
        </strong>
        <p className={styles.summaryText}>
          <AnimatedNumber
            value={warningCount}
            duration={1400}
            resetKey={`${animateKey}-warning`}
            formatter={(value) => `${Math.round(value)} sản phẩm`}
          />{" "}
          khác cần tiếp tục theo dõi.
        </p>
      </div>
    </div>
  );
}

function LowStockRow({ item }: { item: LowStockProduct }) {
  return (
    <tr>
      <td className={styles.productNameCell}>
        <div className={styles.productNameWrap}>
          <span className={styles.productName}>{item.tenSanPham}</span>
          <span className={styles.productCode}>{item.maSanPham}</span>
        </div>
      </td>
      <td>
        <span
          className={`${styles.stockBadge} ${getStockClass(item.soLuongTon)}`}
        >
          {item.soLuongTon}
        </span>
      </td>
      <td>{formatExpiryDate(item.hanSuDung)}</td>
    </tr>
  );
}

export default function DashboardPage() {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayString());
  const [data, setData] = useState<DashboardOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [animationSeed, setAnimationSeed] = useState(0);

  const loadDashboard = useCallback(async (date: string, isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const result = await fetchDashboardOverview(date, 10, 8);
      setData(result);
      setAnimationSeed((prev) => prev + 1);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Không tải được dữ liệu dashboard";
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(selectedDate);
  }, [selectedDate, loadDashboard]);

  const completionPercent = useMemo(() => {
    return getCompletionPercent(data?.tongDoanhThuNgayDuocChon);
  }, [data]);

  const dashboardStats = useMemo(() => {
    const selectedRevenue = data?.tongDoanhThuNgayDuocChon;
    const totalRevenue = selectedRevenue?.tongDoanhThu ?? 0;
    const completedRevenue = selectedRevenue?.daHoanThanh ?? 0;
    const pendingRevenue = selectedRevenue?.dangCho ?? 0;

    const cashAmount = data?.thanhToanHomNay?.tienMat?.tongTien ?? 0;
    const bankAmount = data?.thanhToanHomNay?.chuyenKhoan?.tongTien ?? 0;
    const cashCount = data?.thanhToanHomNay?.tienMat?.soLuot ?? 0;
    const bankCount = data?.thanhToanHomNay?.chuyenKhoan?.soLuot ?? 0;
    const totalPayment = cashAmount + bankAmount;

    const appointmentTotal = data?.lichHenTrongNgay?.tongSoLuot ?? 0;
    const appointmentPending = data?.lichHenTrongNgay?.pending ?? 0;
    const appointmentConfirmed = data?.lichHenTrongNgay?.confirmed ?? 0;

    const lowStockItems = data?.sanPhamSapHetHang ?? [];
    const criticalCount = lowStockItems.filter(
      (item) => item.soLuongTon <= 3,
    ).length;
    const warningCount = lowStockItems.filter(
      (item) => item.soLuongTon > 3 && item.soLuongTon <= 10,
    ).length;
    const lowestStock =
      lowStockItems.length > 0
        ? lowStockItems.reduce((min, item) =>
            item.soLuongTon < min.soLuongTon ? item : min,
          )
        : null;

    return {
      totalRevenue,
      completedRevenue,
      pendingRevenue,
      completedRevenuePercent:
        totalRevenue > 0 ? (completedRevenue / totalRevenue) * 100 : 0,
      pendingRevenuePercent:
        totalRevenue > 0 ? (pendingRevenue / totalRevenue) * 100 : 0,
      cashAmount,
      bankAmount,
      cashCount,
      bankCount,
      totalPayment,
      cashPercent: totalPayment > 0 ? (cashAmount / totalPayment) * 100 : 0,
      bankPercent: totalPayment > 0 ? (bankAmount / totalPayment) * 100 : 0,
      appointmentTotal,
      appointmentPending,
      appointmentConfirmed,
      appointmentConfirmedPercent:
        appointmentTotal > 0
          ? (appointmentConfirmed / appointmentTotal) * 100
          : 0,
      appointmentPendingPercent:
        appointmentTotal > 0
          ? (appointmentPending / appointmentTotal) * 100
          : 0,
      lowStockItems,
      criticalCount,
      warningCount,
      lowestStock,
    };
  }, [data]);

  const animatedCompletionPercent = useAnimatedPercent(
    completionPercent,
    1500,
    `${animationSeed}-ring`,
  );
  const animatedTotalRevenue = useCountUp(
    dashboardStats.totalRevenue,
    1500,
    `${animationSeed}-total-revenue`,
  );

  const radius = 92;
  const stroke = 16;
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset =
    circumference - (animatedCompletionPercent / 100) * circumference;

  if (loading && !data) {
    return (
      <div className={styles.page}>
        <div className={styles.toolbar}>
          <div className={styles.dateInputSkeleton} />
        </div>

        <div className={styles.loadingBox}>Đang tải dashboard...</div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <div className={styles.dateWrap}>
          <input
            type="date"
            className={styles.dateInput}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={() => loadDashboard(selectedDate, true)}
        >
          {refreshing ? "Đang tải..." : "Làm mới"}
        </button>
      </div>

      {error ? <div className={styles.errorBox}>{error}</div> : null}

      <div className={styles.overviewLayout}>
        <section className={`${styles.card} ${styles.totalCard}`}>
          <div className={styles.cardGlow} />
          <div className={styles.totalHeader}>
            <div>
              <h2 className={styles.totalTitle}>Tổng doanh thu</h2>
              <p className={styles.totalDate}>
                {formatDisplayDate(data?.selectedDate || selectedDate)}
              </p>
            </div>
            <span className={styles.liveBadge}>Live</span>
          </div>

          <div className={styles.chartWrap}>
            <div className={styles.chartHalo} />
            <svg
              className={styles.progressRing}
              width="250"
              height="250"
              viewBox="0 0 250 250"
            >
              <defs>
                <linearGradient
                  id="ringGradient"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#f7a8b7" />
                  <stop offset="45%" stopColor="#eb6b84" />
                  <stop offset="100%" stopColor="#ce4965" />
                </linearGradient>
              </defs>

              <circle
                className={styles.progressRingBg}
                strokeWidth={stroke}
                fill="transparent"
                r={normalizedRadius}
                cx="125"
                cy="125"
              />
              <circle
                className={styles.progressRingValue}
                strokeWidth={stroke}
                strokeDasharray={`${circumference} ${circumference}`}
                style={{ strokeDashoffset }}
                strokeLinecap="round"
                fill="transparent"
                r={normalizedRadius}
                cx="125"
                cy="125"
              />
            </svg>

            <div className={styles.chartCenter}>
              <div className={styles.chartCaption}>Doanh thu ngày chọn</div>
              <div className={styles.chartNumber}>
                {formatCurrency(animatedTotalRevenue)}
              </div>
              <div className={styles.chartCurrency}>VNĐ</div>
              <div className={styles.chartPercent}>
                {Math.round(animatedCompletionPercent)}%
              </div>
            </div>
          </div>

          <div className={styles.ringLegend}>
            <div className={styles.ringLegendItem}>
              <span
                className={`${styles.legendDot} ${styles.legendDotPrimary}`}
              />
              <span>Đã hoàn thành</span>
            </div>
            <div className={styles.ringLegendItem}>
              <span
                className={`${styles.legendDot} ${styles.legendDotMuted}`}
              />
              <span>Còn lại</span>
            </div>
          </div>
        </section>

        <div className={styles.sidePanel}>
          <div className={styles.revenueGrid}>
            <RevenueSummaryCard
              title="Doanh thu hôm nay"
              block={data?.doanhThuHomNay}
              animateKey={`${animationSeed}-today`}
            />
            <RevenueSummaryCard
              title="Doanh thu tuần này"
              block={data?.doanhThuTuanNay}
              animateKey={`${animationSeed}-week`}
            />
            <RevenueSummaryCard
              title="Doanh thu tháng này"
              block={data?.doanhThuThangNay}
              animateKey={`${animationSeed}-month`}
            />
          </div>

          <div className={styles.metricGrid}>
            <MiniMetricCard
              title="Tổng tiền mặt"
              value={dashboardStats.cashAmount}
              animateKey={`${animationSeed}-cash`}
              metaRows={[
                {
                  label: "Số lượt:",
                  value: dashboardStats.cashCount,
                  suffix: " lượt",
                },
              ]}
            />

            <MiniMetricCard
              title="Tổng tiền chuyển khoản"
              value={dashboardStats.bankAmount}
              animateKey={`${animationSeed}-bank`}
              metaRows={[
                {
                  label: "Số lượt:",
                  value: dashboardStats.bankCount,
                  suffix: " lượt",
                },
              ]}
            />

            <MiniMetricCard
              title={`Số lượt đặt lịch ngày: ${formatDisplayDate(
                data?.selectedDate || selectedDate,
              )}`}
              value={`${dashboardStats.appointmentTotal} lượt`}
              animateKey={`${animationSeed}-booking`}
              metaRows={[
                {
                  label: "Chờ xác nhận:",
                  value: dashboardStats.appointmentPending,
                  suffix: " lượt",
                },
                {
                  label: "Đã xác nhận:",
                  value: dashboardStats.appointmentConfirmed,
                  tone: "success",
                  suffix: " lượt",
                },
              ]}
            />

            <MiniMetricCard
              title="Sản phẩm sắp hết"
              value={`${dashboardStats.lowStockItems.length} sản phẩm`}
              animateKey={`${animationSeed}-stock`}
              tone="danger"
              metaRows={[
                {
                  label: "Mức nguy cấp:",
                  value: dashboardStats.criticalCount,
                  tone: "danger",
                  suffix: " sản phẩm",
                },
                {
                  label: "Cần theo dõi:",
                  value: dashboardStats.warningCount,
                  tone: "success",
                  suffix: " sản phẩm",
                },
              ]}
            />
          </div>
        </div>
      </div>

      <div className={styles.detailsGrid}>
        <section className={`${styles.card} ${styles.analyticsCard}`}>
          <div className={styles.cardGlow} />
          <div className={styles.sectionHeader}>
            <div>
              <p className={styles.sectionEyebrow}>Chi tiết vận hành</p>
              <h3 className={styles.sectionTitle}>Phân tích nhanh theo ngày</h3>
            </div>
            <span className={styles.sectionBadge}>
              Cập nhật theo ngày đã chọn
            </span>
          </div>

          <div className={styles.insightList}>
            <InsightProgress
              label="Doanh thu đã hoàn thành"
              value={formatCurrencyVND(dashboardStats.completedRevenue)}
              percent={dashboardStats.completedRevenuePercent}
              helper="Tỷ trọng doanh thu đã chốt thành công"
              animateKey={`${animationSeed}-done`}
            />

            <InsightProgress
              label="Doanh thu đang chờ"
              value={formatCurrencyVND(dashboardStats.pendingRevenue)}
              percent={dashboardStats.pendingRevenuePercent}
              helper="Phần doanh thu đang chờ xử lý"
              animateKey={`${animationSeed}-pending`}
            />

            <InsightProgress
              label="Lịch hẹn đã xác nhận"
              value={`${dashboardStats.appointmentConfirmed} lượt`}
              percent={dashboardStats.appointmentConfirmedPercent}
              helper="Tỷ lệ lịch hẹn đã được xác nhận"
              animateKey={`${animationSeed}-confirmed`}
            />

            <InsightProgress
              label="Tỷ lệ tiền mặt"
              value={formatCurrencyVND(dashboardStats.cashAmount)}
              percent={dashboardStats.cashPercent}
              helper="Tỷ trọng thanh toán bằng tiền mặt"
              animateKey={`${animationSeed}-cashrate`}
            />
          </div>

          <QuickStats
            totalTransactions={
              dashboardStats.cashCount + dashboardStats.bankCount
            }
            totalPayment={dashboardStats.totalPayment}
            lowestStockText={
              dashboardStats.lowestStock
                ? `${dashboardStats.lowestStock.tenSanPham} (${dashboardStats.lowestStock.soLuongTon})`
                : "Không có"
            }
            animateKey={`${animationSeed}-quick`}
          />
        </section>

        <section className={`${styles.card} ${styles.lowStockCard}`}>
          <div className={styles.cardGlow} />
          <div className={styles.sectionHeader}>
            <div>
              <p className={styles.sectionEyebrow}>Kho hàng</p>
              <h3 className={styles.sectionTitle}>
                Danh sách sản phẩm sắp hết
              </h3>
            </div>
            <span className={styles.sectionBadge}>Ưu tiên nhập hàng sớm</span>
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Tồn kho</th>
                  <th>Hạn sử dụng</th>
                </tr>
              </thead>
              <tbody>
                {dashboardStats.lowStockItems.length ? (
                  dashboardStats.lowStockItems.map((item) => (
                    <LowStockRow key={item.id} item={item} />
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className={styles.emptyRow}>
                      Không có sản phẩm sắp hết hàng
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className={`${styles.card} ${styles.summaryStrip}`}>
        <div className={styles.cardGlow} />
        <div className={styles.sectionHeader}>
          <div>
            <p className={styles.sectionEyebrow}>Tổng quan thêm</p>
            <h3 className={styles.sectionTitle}>Góc nhìn chi tiết hơn</h3>
          </div>
        </div>

        <SummaryBoxes
          totalRevenue={dashboardStats.totalRevenue}
          completionPercent={completionPercent}
          cashPercent={dashboardStats.cashPercent}
          bankPercent={dashboardStats.bankPercent}
          appointmentConfirmed={dashboardStats.appointmentConfirmed}
          appointmentTotal={dashboardStats.appointmentTotal}
          appointmentConfirmedPercent={
            dashboardStats.appointmentConfirmedPercent
          }
          criticalCount={dashboardStats.criticalCount}
          warningCount={dashboardStats.warningCount}
          animateKey={`${animationSeed}-summary`}
        />
      </section>
    </div>
  );
}
