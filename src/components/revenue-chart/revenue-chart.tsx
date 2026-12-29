"use client";

import { useState } from "react";
import "./revenue-chart.css";

export type RevenueDataPoint = {
  label: string;
  revenue: number;
};

export type OrderStatusDatum = {
  label: string;
  count: number;
  kind: "completed" | "processing" | "pending";
};

type RevenuePeriod =
  | "Last 7 days"
  | "Last 30 days"
  | "Last 90 days"
  | "This year";

type RevenueChartProps = {
  data?: Partial<Record<RevenuePeriod, RevenueDataPoint[]>>;
  orderStatuses?: OrderStatusDatum[];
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

const defaultData: Record<RevenuePeriod, RevenueDataPoint[]> = {
  "Last 7 days": [
    { label: "May 24", revenue: 4800 },
    { label: "May 25", revenue: 5600 },
    { label: "May 26", revenue: 5400 },
    { label: "May 27", revenue: 6700 },
    { label: "May 28", revenue: 6300 },
    { label: "May 29", revenue: 7600 },
    { label: "May 30", revenue: 8400 },
  ],
  "Last 30 days": [
    { label: "May 01", revenue: 1700 },
    { label: "May 06", revenue: 3200 },
    { label: "May 11", revenue: 4600 },
    { label: "May 16", revenue: 5100 },
    { label: "May 21", revenue: 6400 },
    { label: "May 26", revenue: 7000 },
    { label: "May 30", revenue: 8400 },
  ],
  "Last 90 days": [
    { label: "Mar 01", revenue: 2100 },
    { label: "Mar 15", revenue: 2800 },
    { label: "Apr 01", revenue: 3900 },
    { label: "Apr 15", revenue: 4500 },
    { label: "May 01", revenue: 5800 },
    { label: "May 15", revenue: 6900 },
    { label: "May 30", revenue: 8400 },
  ],
  "This year": [
    { label: "Jan", revenue: 1800 },
    { label: "Feb", revenue: 2500 },
    { label: "Mar", revenue: 3600 },
    { label: "Apr", revenue: 4700 },
    { label: "May", revenue: 6200 },
    { label: "Jun", revenue: 7100 },
    { label: "Jul", revenue: 8400 },
  ],
};

const defaultOrderStatuses: OrderStatusDatum[] = [
  { label: "Completed", count: 624, kind: "completed" },
  { label: "Processing", count: 374, kind: "processing" },
  { label: "Pending", count: 250, kind: "pending" },
];

const chartWidth = 760;
const chartHeight = 300;
const chartPadding = { top: 16, right: 12, bottom: 38, left: 52 };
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
          <p className="order-status__subtitle">Current order breakdown</p>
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
  data = {},
  orderStatuses = defaultOrderStatuses,
}: RevenueChartProps) {
  const [selectedPeriod, setSelectedPeriod] =
    useState<RevenuePeriod>("Last 30 days");
  const points = data[selectedPeriod] ?? defaultData[selectedPeriod];
  const maximumRevenue = Math.max(
    ...points.map((point) => point.revenue),
    8000,
  );
  const yAxisMaximum = Math.max(9000, Math.ceil(maximumRevenue / 1000) * 1000);
  const plotWidth = chartWidth - chartPadding.left - chartPadding.right;
  const plotHeight = chartHeight - chartPadding.top - chartPadding.bottom;
  const baseline = chartPadding.top + plotHeight;
  const chartCoordinates = points.map((point, pointIndex) => ({
    x:
      chartPadding.left +
      (pointIndex * plotWidth) / Math.max(points.length - 1, 1),
    y:
      chartPadding.top +
      plotHeight -
      (point.revenue / yAxisMaximum) * plotHeight,
  }));
  const linePath = createSmoothPath(chartCoordinates);
  const firstCoordinate = chartCoordinates[0];
  const lastCoordinate = chartCoordinates[chartCoordinates.length - 1];
  const areaPath =
    firstCoordinate && lastCoordinate
      ? `${linePath} L ${lastCoordinate.x} ${baseline} L ${firstCoordinate.x} ${baseline} Z`
      : "";
  const selectedPoint =
    chartCoordinates[Math.min(4, chartCoordinates.length - 1)];
  const yAxisTicks = Array.from(
    { length: Math.floor(yAxisMaximum / 2000) + 1 },
    (_, tickIndex) => tickIndex * 2000,
  );

  return (
    <>
      <article className="chart-panel revenue-chart">
        <div className="panel-header revenue-chart__header">
          <div>
            <h2 className="revenue-chart__title">Revenue overview</h2>
            <p className="revenue-chart__subtitle">
              Revenue performance over the selected period
            </p>
          </div>
          <label className="revenue-chart__period-wrap">
            <span className="visually-hidden">Chart period</span>
            <select
              className="revenue-chart__period"
              value={selectedPeriod}
              onChange={(event) =>
                setSelectedPeriod(event.target.value as RevenuePeriod)
              }
            >
              {Object.keys(defaultData).map((period) => (
                <option key={period} value={period}>
                  {period}
                </option>
              ))}
            </select>
            <svg aria-hidden="true" viewBox="0 0 12 12">
              <path d="m3 4.5 3 3 3-3" />
            </svg>
          </label>
        </div>

        {points.length === 0 ? (
          <p className="revenue-chart__empty">
            No revenue data for this period.
          </p>
        ) : (
          <div className="revenue-chart__plot">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              preserveAspectRatio="none"
              role="img"
              aria-labelledby="revenue-chart-title revenue-chart-description"
            >
              <title id="revenue-chart-title">Revenue overview</title>
              <desc id="revenue-chart-description">
                Revenue values over {selectedPeriod.toLowerCase()}.
              </desc>
              <defs>
                <linearGradient
                  id="revenue-chart-fill"
                  x1="0"
                  x2="0"
                  y1="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#5278ff" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#5278ff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <g className="revenue-chart__grid">
                {yAxisTicks.map((tickValue) => {
                  const y =
                    chartPadding.top +
                    plotHeight -
                    (tickValue / yAxisMaximum) * plotHeight;

                  return (
                    <g key={tickValue}>
                      <line
                        x1={chartPadding.left}
                        y1={y}
                        x2={chartWidth - chartPadding.right}
                        y2={y}
                      />
                      <text
                        x={chartPadding.left - 14}
                        y={y + 4}
                        textAnchor="end"
                      >
                        {tickValue === 0 ? "$0" : `$${tickValue / 1000}k`}
                      </text>
                    </g>
                  );
                })}
              </g>
              <path className="revenue-chart__area" d={areaPath} />
              <path className="revenue-chart__line" d={linePath} />
              {selectedPoint && (
                <circle
                  className="revenue-chart__point"
                  cx={selectedPoint.x}
                  cy={selectedPoint.y}
                  r="6"
                />
              )}
              <g className="revenue-chart__labels">
                {points.map((point, pointIndex) => {
                  const x =
                    chartPadding.left +
                    (pointIndex * plotWidth) / Math.max(points.length - 1, 1);
                  const anchor =
                    pointIndex === 0
                      ? "start"
                      : pointIndex === points.length - 1
                        ? "end"
                        : "middle";

                  return (
                    <text
                      key={`${point.label}-${pointIndex}`}
                      x={x}
                      y={chartHeight - 8}
                      textAnchor={anchor}
                    >
                      {point.label}
                    </text>
                  );
                })}
              </g>
            </svg>
          </div>
        )}
      </article>
      <OrderStatusPanel statuses={orderStatuses} />
    </>
  );
}
