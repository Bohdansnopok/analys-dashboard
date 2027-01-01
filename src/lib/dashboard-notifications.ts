import type { DashboardData } from "@/components/dashboard-data/dashboard-data";
import type { DashboardSettings } from "@/components/dashboard-settings/dashboard-settings";
import { formatCurrency } from "@/lib/format";

export type DashboardNotification = {
  id: string;
  title: string;
  body: string;
  date: string;
};

function dateIsInLastSevenDays(value: string, today: Date) {
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Number.isFinite(timestamp) && timestamp >= todayUtc - 6 * 86_400_000 && timestamp <= todayUtc;
}

export function buildDashboardNotifications(
  data: DashboardData,
  settings: DashboardSettings,
  now = new Date(),
): DashboardNotification[] {
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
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
    const weeklyOrders = data.orders.filter((order) => dateIsInLastSevenDays(order.date, today));
    const weeklyIncome = data.incomeRecords
      .filter((record) => dateIsInLastSevenDays(record.date, today))
      .reduce((total, record) => total + record.amount, 0);
    const weekStart = new Date(today.getTime() - 6 * 86_400_000).toISOString().slice(0, 10);
    notifications.push({
      id: `weekly-${weekStart}`,
      title: "Weekly performance summary",
      body: `${weeklyOrders.length} order(s) · ${formatCurrency(weeklyIncome, { currency: settings.currency })} income in the last 7 days`,
      date: "Last 7 days",
    });
  }

  return notifications;
}
