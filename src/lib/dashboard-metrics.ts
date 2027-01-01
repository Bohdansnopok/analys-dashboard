import type { DashboardData } from "@/components/dashboard-data/dashboard-data";
import type { DashboardPeriod } from "@/components/dashboard-period/dashboard-period";
import { formatCurrency } from "@/lib/format";

type DateRange = { start: number; end: number };

type MetricResult = {
  revenue: number;
  orders: number;
  customers: number;
  averageOrderValue: number;
};

export type DashboardMetric = {
  title: string;
  value: string;
  change: string;
  negative?: boolean;
};

function dateValue(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return timestamp;
}

function getRanges(period: DashboardPeriod, now: Date): [DateRange, DateRange] {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "All time") {
    return [
      { start: 0, end: today },
      { start: today, end: today },
    ];
  }
  if (period === "This year") {
    const previousYear = now.getFullYear() - 1;
    const previousMonthLastDay = new Date(
      Date.UTC(previousYear, now.getMonth() + 1, 0),
    ).getUTCDate();
    const previousEnd = Date.UTC(
      previousYear,
      now.getMonth(),
      Math.min(now.getDate(), previousMonthLastDay),
    );
    return [
      { start: Date.UTC(now.getFullYear(), 0, 1), end: today },
      { start: Date.UTC(previousYear, 0, 1), end: previousEnd },
    ];
  }

  const dayCount = period === "Last 7 days" ? 7 : period === "Last 90 days" ? 90 : 30;
  return [
    { start: today - (dayCount - 1) * 86_400_000, end: today },
    {
      start: today - (dayCount * 2 - 1) * 86_400_000,
      end: today - dayCount * 86_400_000,
    },
  ];
}

function summarize(data: DashboardData, range: DateRange): MetricResult {
  const income = data.incomeRecords.reduce((total, record) => {
    const date = dateValue(record.date);
    return date !== null && date >= range.start && date <= range.end
      ? total + record.amount
      : total;
  }, 0);

  const ordersInRange = data.orders.filter((order) => {
    const date = dateValue(order.date);
    return date !== null && date >= range.start && date <= range.end;
  });

  const firstOrderByCustomer = new Map<string, number>();
  for (const order of data.orders) {
    const date = dateValue(order.date);
    if (date === null) continue;
    const customerKey = order.email.trim().toLowerCase() || order.id;
    const firstOrder = firstOrderByCustomer.get(customerKey);
    if (firstOrder === undefined || date < firstOrder) {
      firstOrderByCustomer.set(customerKey, date);
    }
  }

  const customers = [...firstOrderByCustomer.values()].filter(
    (date) => date >= range.start && date <= range.end,
  ).length;
  const orderValue = ordersInRange.reduce((total, order) => total + order.amount, 0);
  return {
    revenue: income,
    orders: ordersInRange.length,
    customers,
    averageOrderValue: ordersInRange.length ? orderValue / ordersInRange.length : 0,
  };
}

function formatChange(current: number, previous: number) {
  if (previous === 0) return current === 0 ? "0.0%" : "New";
  const change = ((current - previous) / Math.abs(previous)) * 100;
  return `${change > 0 ? "+" : change < 0 ? "−" : ""}${Math.abs(change).toFixed(1)}%`;
}

export function getDashboardMetrics(
  data: DashboardData,
  period: DashboardPeriod,
  now = new Date(),
  currency = "USD",
): DashboardMetric[] {
  const [currentRange, previousRange] = getRanges(period, now);
  const current = summarize(data, currentRange);
  const previous = summarize(data, previousRange);
  const averageChange = formatChange(current.averageOrderValue, previous.averageOrderValue);

  return [
    {
      title: "Total Revenue",
      value: formatCurrency(current.revenue, { currency }),
      change: formatChange(current.revenue, previous.revenue),
    },
    {
      title: "Total orders",
      value: current.orders.toLocaleString("en-US"),
      change: formatChange(current.orders, previous.orders),
    },
    {
      title: "New customers",
      value: current.customers.toLocaleString("en-US"),
      change: formatChange(current.customers, previous.customers),
    },
    {
      title: "Average order value",
      value: formatCurrency(current.averageOrderValue, { currency }),
      change: averageChange,
      negative: averageChange.startsWith("−"),
    },
  ];
}
