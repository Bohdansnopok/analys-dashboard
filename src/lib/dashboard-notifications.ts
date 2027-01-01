import type { DashboardData } from "@/components/dashboard-data/dashboard-data";
import type { DashboardSettings } from "@/components/dashboard-settings/dashboard-settings";
import { formatCurrency } from "@/lib/format";

export type DashboardNotification = {
  id: string;
  title: string;
  body: string;
  date: string;
};

function dateIsInLastSevenDays(value: string, todayUtc: number) {
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(timestamp) && timestamp >= todayUtc - 6 * 86_400_000 && timestamp <= todayUtc;
}

function getWorkspaceDate(now: Date, timeZone: string) {
  try {
    const values = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const read = (type: string) => values.find((part) => part.type === type)?.value ?? "";
    return `${read("year")}-${read("month")}-${read("day")}`;
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export function buildDashboardNotifications(
  data: DashboardData,
  settings: DashboardSettings,
  now = new Date(),
): DashboardNotification[] {
  const todayDate = getWorkspaceDate(now, settings.timeZone);
  const todayUtc = Date.parse(`${todayDate}T00:00:00Z`);
  const notifications: DashboardNotification[] = [];

  if (settings.orderUpdates) {
    for (const order of [...data.orders]
      .sort((first, second) => second.date.localeCompare(first.date))
      .slice(0, 10)) {
      notifications.push({
        id: `order-${order.id}-${order.status}-${order.date}`,
        title: `Order ${order.id} · ${order.status}`,
        body: `${order.customer} · ${formatCurrency(order.amount, { currency: settings.currency })}`,
        date: order.date,
      });
    }
  }

  if (settings.lowInventoryAlerts) {
    for (const product of data.products) {
      if (product.stock === undefined || product.stock > settings.lowInventoryThreshold) continue;
      notifications.push({
        id: `inventory-${product.sku}-${product.stock}`,
        title: `Low stock · ${product.name}`,
        body: `${product.stock} unit(s) remaining · SKU ${product.sku}`,
        date: "Inventory",
      });
    }
  }

  if (settings.weeklySummary) {
    const weeklyOrders = data.orders.filter((order) => dateIsInLastSevenDays(order.date, todayUtc));
    const weeklyIncome = data.incomeRecords
      .filter((record) => dateIsInLastSevenDays(record.date, todayUtc))
      .reduce((total, record) => total + record.amount, 0);
    const weekStart = new Date(todayUtc - 6 * 86_400_000).toISOString().slice(0, 10);
    notifications.push({
      id: `weekly-${weekStart}`,
      title: "Weekly performance summary",
      body: `${weeklyOrders.length} order(s) · ${formatCurrency(weeklyIncome, { currency: settings.currency })} income in the last 7 days`,
      date: "Last 7 days",
    });
  }

  return notifications;
}
