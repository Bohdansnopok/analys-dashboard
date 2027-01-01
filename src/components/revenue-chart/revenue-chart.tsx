"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { useDashboardData } from "@/components/dashboard-data/dashboard-data";
import { useDashboardSettings } from "@/components/dashboard-settings/dashboard-settings";
import {
  type DashboardPeriod,
  useDashboardPeriod,
} from "@/components/dashboard-period/dashboard-period";
import { formatCurrency, formatDate as formatIntlDate } from "@/lib/format";
import "./revenue-chart.css";

export type RevenueDataPoint = {
  /** Calendar date in YYYY-MM-DD format. */
  date: string;
  revenue: number;
};

type ChartGranularity = "Daily" | "Weekly" | "Monthly";

export type OrderStatusDatum = {
  label: string;
  count: number;
  kind: "completed" | "processing" | "pending";
};

type RevenueChartProps = {
  revenueData?: RevenueDataPoint[];
  orderStatuses?: OrderStatusDatum[];
  showOrderStatuses?: boolean;
};

type ChartCoordinate = {
  x: number;
  y: number;
};

type StatusSegment = OrderStatusDatum & {
  offset: number;
  length: number;
  percentage: number;
};

const chartHeight = 300;
const donutRadius = 61;
const donutCircumference = 2 * Math.PI * donutRadius;

function createSmoothPath(points: ChartCoordinate[]) {
  if (points.length === 0) return "";

  let path = `M ${points[0].x} ${points[0].y}`;

  for (
    let segmentIndex = 0;
    segmentIndex < points.length - 1;
    segmentIndex += 1
  ) {
    const previousPoint = points[Math.max(0, segmentIndex - 1)];
    const currentPoint = points[segmentIndex];
    const nextPoint = points[segmentIndex + 1];
    const followingPoint =
      points[Math.min(points.length - 1, segmentIndex + 2)];
    const controlOneX = currentPoint.x + (nextPoint.x - previousPoint.x) / 6;
    const controlOneY = currentPoint.y + (nextPoint.y - previousPoint.y) / 6;
    const controlTwoX = nextPoint.x - (followingPoint.x - currentPoint.x) / 6;
    const controlTwoY = nextPoint.y - (followingPoint.y - currentPoint.y) / 6;

    path += ` C ${controlOneX} ${controlOneY}, ${controlTwoX} ${controlTwoY}, ${nextPoint.x} ${nextPoint.y}`;
  }

  return path;
}

type DateBucket = {
  start: Date;
  end: Date;
  key: string;
};

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, count: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + count);
  return result;
}

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateKey(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return dateKey(date) === value ? date : null;
}

function getPeriodRange(period: DashboardPeriod, today: Date, offset = 0) {
  const end = startOfDay(today);
  if (period === "All time") {
    const start = new Date(2000, 0, 1);
    return { start, end, previousStart: end, previousEnd: end };
  }
  if (period === "This year") {
    const displayedYear = end.getFullYear() + offset;
    const displayedEnd =
      offset === 0
        ? end
        : new Date(displayedYear, end.getMonth(), end.getDate());
    const start = new Date(displayedYear, 0, 1);
    const previousStart = new Date(displayedYear - 1, 0, 1);
    const previousEnd = new Date(
      displayedYear - 1,
      displayedEnd.getMonth(),
      displayedEnd.getDate(),
    );
    return { start, end: displayedEnd, previousStart, previousEnd };
  }

  const dayCount = period === "Last 7 days" ? 7 : period === "Last 90 days" ? 90 : 30;
  const displayedEnd = addDays(end, dayCount * offset);
  const start = addDays(displayedEnd, -(dayCount - 1));
  const previousEnd = addDays(start, -1);
  const previousStart = addDays(previousEnd, -(dayCount - 1));
  return { start, end: displayedEnd, previousStart, previousEnd };
}

function makeBuckets(start: Date, end: Date, granularity: ChartGranularity) {
  const buckets: DateBucket[] = [];

  if (granularity === "Monthly") {
    let cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    while (cursor <= end) {
      const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
      buckets.push({
        start: cursor < start ? start : cursor,
        end: monthEnd > end ? end : monthEnd,
        key: `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`,
      });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    }
    return buckets;
  }

  const step = granularity === "Weekly" ? 7 : 1;
  for (let cursor = start; cursor <= end; cursor = addDays(cursor, step)) {
    const bucketEnd = addDays(cursor, step - 1);
    const actualEnd = bucketEnd > end ? end : bucketEnd;
    buckets.push({ start: cursor, end: actualEnd, key: dateKey(cursor) });
  }
  return buckets;
}

function sumBucket(records: RevenueDataPoint[], bucket: DateBucket) {
  const from = dateKey(bucket.start);
  const to = dateKey(bucket.end);
  return records.reduce((total, record) => {
    const date = parseDateKey(record.date);
    if (!date || record.date < from || record.date > to) return total;
    return total + (Number.isFinite(record.revenue) ? record.revenue : 0);
  }, 0);
}

function formatDate(date: Date, includeYear = false) {
  return formatIntlDate(date, {
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "numeric" as const } : {}),
  });
}

function formatBucketLabel(bucket: DateBucket, granularity: ChartGranularity) {
  if (granularity === "Monthly") {
    return formatIntlDate(bucket.start, { month: "short" });
  }
  if (granularity === "Weekly") {
    return formatDate(bucket.start);
  }
  return formatDate(bucket.start);
}

function getAxisTickStep(maximum: number) {
  if (maximum <= 0) return 1;

  const rawStep = maximum / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const niceStep = [1, 2, 2.5, 5, 10].find((step) => step >= normalized) ?? 10;
  return niceStep * magnitude;
}

function OrderStatusPanel({ statuses }: { statuses: OrderStatusDatum[] }) {
  const totalOrders = statuses.reduce(
    (total, status) => total + status.count,
    0,
  );
  const statusItems = statuses.map((status) => ({
    ...status,
    percentage:
      totalOrders > 0 ? Math.round((status.count / totalOrders) * 100) : 0,
  }));
  const donutSegments = statuses.reduce<{
    offset: number;
    segments: StatusSegment[];
  }>(
    (accumulated, status) => {
      const fullLength =
        totalOrders > 0 ? (status.count / totalOrders) * donutCircumference : 0;
      const segment: StatusSegment = {
        ...status,
        offset: accumulated.offset,
        length: Math.max(0, fullLength - 1.5),
        percentage:
          totalOrders > 0 ? Math.round((status.count / totalOrders) * 100) : 0,
      };

      return {
        offset: accumulated.offset + fullLength,
        segments: [...accumulated.segments, segment],
      };
    },
    { offset: 0, segments: [] },
  ).segments;
  const statusDescription = statusItems
    .map((status) => `${status.label} ${status.count} (${status.percentage}%)`)
    .join(", ");

  return (
    <article className="status-panel order-status">
      <header className="panel-header order-status__header">
        <div>
          <h2 className="order-status__title">Order status</h2>
          <p className="order-status__subtitle">Order breakdown for the selected period</p>
        </div>
      </header>

      <div className="order-status__donut">
        <svg
          viewBox="0 0 160 160"
          role="img"
          aria-label={`Order status: ${statusDescription}`}
        >
          <circle
            className="order-status__track"
            cx="80"
            cy="80"
            r={donutRadius}
          />
          <g transform="rotate(-90 80 80)">
            {donutSegments.map((segment, segmentIndex) => (
              <circle
                className={`order-status__segment is-${segment.kind}`}
                key={`${segment.kind}-${segmentIndex}`}
                cx="80"
                cy="80"
                r={donutRadius}
                strokeDasharray={`${segment.length} ${donutCircumference - segment.length}`}
                strokeDashoffset={-segment.offset}
              />
            ))}
          </g>
        </svg>
        <div className="order-status__center" aria-hidden="true">
          <strong>{totalOrders.toLocaleString("en-US")}</strong>
          <span>Total orders</span>
        </div>
      </div>

      {totalOrders === 0 && <p className="order-status__empty">No orders in the selected period.</p>}

      <ul className="status-list order-status__list">
        {statusItems.map((status) => (
          <li key={status.kind}>
            <span className="status-key">
              <span className={`status-dot is-${status.kind}`} />
              {status.label}
            </span>
            <strong>
              {status.count.toLocaleString("en-US")} ({status.percentage}%)
            </strong>
          </li>
        ))}
      </ul>
    </article>
  );
}

export default function RevenueChart({
  revenueData = [],
  orderStatuses,
  showOrderStatuses = true,
}: RevenueChartProps) {
  const { period } = useDashboardPeriod();
  const { data } = useDashboardData();
  const { settings } = useDashboardSettings();
  const chartRevenueData = revenueData.length ? revenueData : data.revenuePoints;
  const [granularity, setGranularity] = useState<ChartGranularity>("Daily");
  const [browseState, setBrowseState] = useState<{
    period: DashboardPeriod;
    offset: number;
  }>({ period: "All time", offset: 0 });
  const [plotSize, setPlotSize] = useState({ width: 760, height: chartHeight });
  const [today, setToday] = useState<Date | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const browseOffset = browseState.period === period ? browseState.offset : 0;

  useEffect(() => {
    startTransition(() => setToday(startOfDay(new Date())));
  }, []);

  useEffect(() => {
    const element = plotRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const width = Math.max(1, Math.round(entry.contentRect.width));
      const height = Math.max(1, Math.round(entry.contentRect.height));
      setPlotSize((current) =>
        current.width === width && current.height === height
          ? current
          : { width, height },
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const range = today ? getPeriodRange(period, today, browseOffset) : null;
  const effectiveGranularity: ChartGranularity =
    period === "All time" ? "Monthly" : granularity;
  const ordersInSelectedRange = range
    ? data.orders.filter((order) => {
        const date = parseDateKey(order.date);
        return date !== null && date >= range.start && date <= range.end;
      })
    : [];
  const actualOrderStatuses: OrderStatusDatum[] = [
    { label: "Completed", count: ordersInSelectedRange.filter((order) => order.status === "Completed").length, kind: "completed" },
    { label: "Processing", count: ordersInSelectedRange.filter((order) => order.status === "Processing").length, kind: "processing" },
    { label: "Pending", count: ordersInSelectedRange.filter((order) => order.status === "Pending").length, kind: "pending" },
  ];
  const currentBuckets = range
    ? makeBuckets(range.start, range.end, effectiveGranularity)
    : [];
  const previousBuckets = range
    ? makeBuckets(range.previousStart, range.previousEnd, effectiveGranularity)
    : [];
  const currentValues = currentBuckets.map((bucket) =>
    sumBucket(chartRevenueData, bucket),
  );
  const previousValues = previousBuckets.map((bucket) =>
    sumBucket(chartRevenueData, bucket),
  );
  const rangeContainsData = (start: Date, end: Date) =>
    chartRevenueData.some((point) => {
      const date = parseDateKey(point.date);
      return date !== null && date >= start && date <= end;
    });
  const hasCurrentData = range
    ? rangeContainsData(range.start, range.end)
    : false;
  const hasPreviousData = range
    ? rangeContainsData(range.previousStart, range.previousEnd)
    : false;
  const hasEarlierData = range
    ? chartRevenueData.some((point) => {
        const date = parseDateKey(point.date);
        return date !== null && date < range.start;
      })
    : false;
  const currentTotal = currentValues.reduce((total, value) => total + value, 0);
  const previousTotal = previousValues.reduce(
    (total, value) => total + value,
    0,
  );
  const comparison =
    hasPreviousData && previousTotal !== 0
      ? ((currentTotal - previousTotal) / Math.abs(previousTotal)) * 100
      : null;
  const safeWidth = Math.max(plotSize.width, 280);
  const safeHeight = Math.max(plotSize.height, 220);
  const padding = {
    top: 16,
    right: 12,
    bottom: 42,
    left: safeWidth < 480 ? 44 : 58,
  };
  const plotWidth = Math.max(1, safeWidth - padding.left - padding.right);
  const plotHeight = Math.max(1, safeHeight - padding.top - padding.bottom);
  const baseline = padding.top + plotHeight;
  const maximumRevenue = Math.max(...currentValues, ...previousValues, 0);
  const tickStep = getAxisTickStep(maximumRevenue);
  const tickFractionDigits = tickStep < 1 ? 2 : tickStep < 10 ? 1 : 0;
  const yAxisMaximum = tickStep * 4;
  const toCoordinates = (values: number[]) =>
    values.map((revenue, index) => ({
      x: values.length === 1
        ? padding.left + plotWidth / 2
        : padding.left + (index * plotWidth) / (values.length - 1),
      y: padding.top + plotHeight - (revenue / yAxisMaximum) * plotHeight,
    }));
  const currentCoordinates = toCoordinates(currentValues);
  const previousCoordinates = toCoordinates(previousValues);
  const currentLine = createSmoothPath(currentCoordinates);
  const previousLine = createSmoothPath(previousCoordinates);
  const firstCurrent = currentCoordinates[0];
  const lastCurrent = currentCoordinates[currentCoordinates.length - 1];
  const areaPath =
    firstCurrent && lastCurrent && hasCurrentData
      ? `${currentLine} L ${lastCurrent.x} ${baseline} L ${firstCurrent.x} ${baseline} Z`
      : "";
  const maxAxisLabels = safeWidth < 360 ? 3 : safeWidth < 520 ? 4 : safeWidth < 760 ? 5 : 7;
  const labelCount = Math.min(maxAxisLabels, currentBuckets.length);
  const labelIndexes = Array.from({ length: labelCount }, (_, index) =>
    labelCount === 1
      ? 0
      : Math.round((index * (currentBuckets.length - 1)) / (labelCount - 1)),
  );
  const periodDateLabel = range
    ? `${formatDate(range.start, range.start.getFullYear() !== range.end.getFullYear())} – ${formatDate(range.end, true)}`
    : "Loading date range…";
  const shiftRange = (offset: number) => {
    setBrowseState({ period, offset: Math.min(0, browseOffset + offset) });
  };

  return (
    <>
      <article className="chart-panel revenue-chart">
        <div className="panel-header revenue-chart__header">
          <div>
            <h2 className="revenue-chart__title">Revenue overview</h2>
            <p className="revenue-chart__subtitle">
              Revenue from {periodDateLabel}
            </p>
          </div>
          <div className="revenue-chart__actions">
            <div className="revenue-chart__history" role="group" aria-label="Browse revenue history">
              <button
                className="revenue-chart__history-button"
                type="button"
                aria-label="Show earlier revenue"
                title="Show earlier revenue"
                disabled={!hasEarlierData}
                onClick={() => shiftRange(-1)}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m10 3-5 5 5 5" /></svg>
              </button>
              <button
                className="revenue-chart__history-button"
                type="button"
                aria-label="Show later revenue"
                title="Show later revenue"
                disabled={browseOffset >= 0}
                onClick={() => shiftRange(1)}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m6 3 5 5-5 5" /></svg>
              </button>
            </div>
            {(hasCurrentData || hasPreviousData) && (
              <div className="revenue-chart__legend" aria-hidden="true">
                {hasCurrentData && <span><i className="is-current" />Current</span>}
                {hasPreviousData && <span><i className="is-previous" />Previous</span>}
              </div>
            )}
            <label className="revenue-chart__period-wrap">
              <span className="visually-hidden">Chart granularity</span>
              <select
                className="revenue-chart__period"
                value={granularity}
                onChange={(event) =>
                  setGranularity(event.target.value as ChartGranularity)
                }
                aria-label="Chart granularity"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
            </label>
          </div>
        </div>

        <div className="revenue-chart__plot" ref={plotRef}>
          <svg
            viewBox={`0 0 ${safeWidth} ${safeHeight}`}
            preserveAspectRatio="none"
            role="img"
            aria-labelledby="revenue-chart-title revenue-chart-description"
          >
            <title id="revenue-chart-title">Revenue overview</title>
            <desc id="revenue-chart-description">
              {range
                ? `Revenue from ${formatDate(range.start, true)} through ${formatDate(range.end, true)} grouped ${granularity.toLowerCase()}.`
                : "Loading the current date range."}
            </desc>
            <defs>
              <linearGradient id="revenue-chart-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#5278ff" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#5278ff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g className="revenue-chart__grid">
              {Array.from({ length: 5 }, (_, tickIndex) => {
                const tickValue = tickStep * tickIndex;
                const y = padding.top + plotHeight - (tickIndex / 4) * plotHeight;
                return (
                  <g key={tickValue}>
                    <line x1={padding.left} y1={y} x2={safeWidth - padding.right} y2={y} />
                    <text x={padding.left - 10} y={y + 4} textAnchor="end">
                      {formatCurrency(tickValue, { currency: settings.currency, maximumFractionDigits: tickFractionDigits })}
                    </text>
                  </g>
                );
              })}
            </g>
            {hasCurrentData && <path className="revenue-chart__area" d={areaPath} />}
            {hasPreviousData && previousCoordinates.length > 1 && (
              <path className="revenue-chart__previous-line" d={previousLine} />
            )}
            {hasCurrentData && currentCoordinates.length > 1 && (
              <path className="revenue-chart__line" d={currentLine} />
            )}
            {hasCurrentData && currentCoordinates.length === 1 && firstCurrent && (
              <circle className="revenue-chart__point" cx={firstCurrent.x} cy={firstCurrent.y} r="5">
                <title>{`${formatDate(currentBuckets[0].start, true)}: ${formatCurrency(currentValues[0], { currency: settings.currency, maximumFractionDigits: 2 })}`}</title>
              </circle>
            )}
            {hasCurrentData && currentCoordinates.length > 1 &&
              labelIndexes.map((pointIndex) => {
                const point = currentCoordinates[pointIndex];
                const bucket = currentBuckets[pointIndex];
                if (!point || !bucket) return null;
                return (
                  <circle className="revenue-chart__point" key={bucket.key} cx={point.x} cy={point.y} r="4">
                    <title>{`${formatDate(bucket.start, true)}: ${formatCurrency(currentValues[pointIndex], { currency: settings.currency, maximumFractionDigits: 2 })}`}</title>
                  </circle>
                );
              })}
            <g className="revenue-chart__labels">
              {labelIndexes.map((pointIndex) => {
                const bucket = currentBuckets[pointIndex];
                if (!bucket) return null;
                const x =
                  currentBuckets.length === 1
                    ? padding.left + plotWidth / 2
                    : padding.left +
                      (pointIndex * plotWidth) / (currentBuckets.length - 1);
                const anchor =
                  currentBuckets.length === 1
                    ? "middle"
                    : pointIndex === 0
                    ? "start"
                    : pointIndex === currentBuckets.length - 1
                      ? "end"
                      : "middle";
                return (
                  <text key={bucket.key} x={x} y={safeHeight - 8} textAnchor={anchor}>
                    {formatBucketLabel(bucket, effectiveGranularity)}
                  </text>
                );
              })}
            </g>
          </svg>
          {today && !hasCurrentData && (
            <div className="revenue-chart__empty-overlay">
              <strong>No revenue records for this period</strong>
              <span>Add income records in admin to show revenue here.</span>
            </div>
          )}
        </div>
        <footer className="revenue-chart__footer">
          <span>{periodDateLabel}</span>
          <strong>
            Period total: {hasCurrentData ? formatCurrency(currentTotal, { currency: settings.currency, maximumFractionDigits: 0 }) : "—"}
          </strong>
          <span>
            {comparison === null
              ? "No previous-period data"
              : `${comparison >= 0 ? "+" : ""}${comparison.toFixed(1)}% vs previous period`}
          </span>
        </footer>
      </article>
      {showOrderStatuses && <OrderStatusPanel statuses={orderStatuses ?? actualOrderStatuses} />}
    </>
  );
}
