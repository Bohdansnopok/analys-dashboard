"use client";

import { createContext, startTransition, useContext, useEffect, useState, type ReactNode } from "react";

export type ReportPeriod = "Last 7 days" | "Last 30 days" | "Last 90 days" | "This year";
export type OrderStatus = "Completed" | "Processing" | "Pending";

export type PeriodMetric = {
  revenue: number;
  orders: number;
  customers: number;
  average: number;
  change: string;
  ordersChange: string;
  customersChange: string;
  averageChange: string;
};

export type ProductRecord = {
  name: string;
  category: string;
  sku: string;
  units: number;
  revenue: number;
  change: string;
};

export type RevenueSourceRecord = { id: string; name: string; amount: number };
export type ExpenseCategoryRecord = { id: string; name: string; amount: number };
export type RevenuePoint = { id: string; date: string; revenue: number };
export type IncomeRecord = {
  id: string;
  date: string;
  category: string;
  amount: number;
  paymentMethod: string;
  payee: string;
  details: string;
  periods: ReportPeriod[];
  inLast30Days: boolean;
};
export type ExpenseRecord = IncomeRecord;
export type AdminNote = {
  id: string;
  recordType: string;
  relatedRecord: string;
  body: string;
  createdAt: number;
  createdBy: string;
};
export type OrderRecord = {
  id: string;
  initials: string;
  customer: string;
  email: string;
  date: string;
  amount: number;
  status: OrderStatus;
  avatarClass: string;
};

export type DashboardData = {
  periodMetrics: Record<ReportPeriod, PeriodMetric>;
  financial: {
    income: number;
    expenses: number;
    netIncome: number;
    target: number;
    incomeChange: string;
    expenseChange: string;
    netChange: string;
  };
  products: ProductRecord[];
  revenueSources: RevenueSourceRecord[];
  expenses: ExpenseCategoryRecord[];
  revenuePoints: RevenuePoint[];
  incomeRecords: IncomeRecord[];
  expenseRecords: ExpenseRecord[];
  notes: AdminNote[];
  orders: OrderRecord[];
};

export const defaultDashboardData: DashboardData = {
  periodMetrics: {
    "Last 7 days": { revenue: 5840, orders: 286, customers: 42, average: 20.42, change: "+6.7%", ordersChange: "+7.1%", customersChange: "+4.2%", averageChange: "+0.8%" },
    "Last 30 days": { revenue: 24580, orders: 1248, customers: 186, average: 19.69, change: "+12.8%", ordersChange: "+8.2%", customersChange: "+5.4%", averageChange: "−2.1%" },
    "Last 90 days": { revenue: 71240, orders: 3864, customers: 612, average: 18.44, change: "+10.2%", ordersChange: "+8.2%", customersChange: "+5.4%", averageChange: "−1.2%" },
    "This year": { revenue: 186420, orders: 10284, customers: 1486, average: 18.12, change: "+14.6%", ordersChange: "+9.8%", customersChange: "+7.3%", averageChange: "−0.6%" },
  },
  financial: { income: 0, expenses: 21730, netIncome: 26564, target: 56000, incomeChange: "+12.8%", expenseChange: "−3.2%", netChange: "+19.6%" },
  products: [
    { name: "Everyday backpack", category: "Accessories", sku: "BP-104", units: 284, revenue: 8520, change: "+18.4%" },
    { name: "Ceramic travel mug", category: "Home & living", sku: "MG-208", units: 216, revenue: 6264, change: "+9.6%" },
    { name: "Insulated bottle", category: "Accessories", sku: "BT-310", units: 192, revenue: 5760, change: "−2.3%" },
    { name: "Canvas weekend tote", category: "Bags", sku: "BG-022", units: 168, revenue: 5040, change: "+6.1%" },
  ],
  revenueSources: [
    { id: "source-online", name: "Online store", amount: 0 },
    { id: "source-marketplace", name: "Marketplace", amount: 0 },
    { id: "source-retail", name: "Retail / in person", amount: 0 },
  ],
  expenses: [
    { id: "expense-inventory", name: "Inventory & supplies", amount: 12240 },
    { id: "expense-marketing", name: "Marketing", amount: 4560 },
    { id: "expense-fees", name: "Fees & shipping", amount: 2940 },
    { id: "expense-refunds", name: "Refunds & adjustments", amount: 1990 },
  ],
  revenuePoints: [],
  incomeRecords: [],
  expenseRecords: [],
  notes: [
    { id: "note-order-2047", recordType: "Order", relatedRecord: "ORD-2047 · Sarah Johnson", body: "Payment confirmation is still pending. Check processor status before changing the order.", createdAt: Date.UTC(2025, 4, 29), createdBy: "admin" },
    { id: "note-product-bp104", recordType: "Product", relatedRecord: "Everyday backpack · BP-104", body: "Backpack sales are up this period. Confirm the next supplier restock.", createdAt: Date.UTC(2025, 4, 28), createdBy: "admin" },
    { id: "note-expense-inventory", recordType: "Expense", relatedRecord: "Inventory & supplies", body: "Review the latest inventory invoice before closing this month’s expenses.", createdAt: Date.UTC(2025, 4, 27), createdBy: "admin" },
  ],
  orders: [
    { id: "ORD-2048", initials: "AM", customer: "Alex Morgan", email: "alex.morgan@example.com", date: "2025-05-30", amount: 248, status: "Completed", avatarClass: "coral" },
    { id: "ORD-2047", initials: "SJ", customer: "Sarah Johnson", email: "sarah.johnson@example.com", date: "2025-05-29", amount: 129.5, status: "Processing", avatarClass: "lavender" },
    { id: "ORD-2046", initials: "DW", customer: "Daniel Wilson", email: "daniel.wilson@example.com", date: "2025-05-28", amount: 86, status: "Completed", avatarClass: "mint" },
    { id: "ORD-2045", initials: "EB", customer: "Emma Brown", email: "emma.brown@example.com", date: "2025-05-27", amount: 315, status: "Pending", avatarClass: "violet" },
    { id: "ORD-2044", initials: "NP", customer: "Noah Parker", email: "noah.parker@example.com", date: "2025-05-26", amount: 424, status: "Completed", avatarClass: "mint" },
    { id: "ORD-2043", initials: "MC", customer: "Mia Carter", email: "mia.carter@example.com", date: "2025-05-25", amount: 74.25, status: "Processing", avatarClass: "coral" },
    { id: "ORD-2042", initials: "LT", customer: "Lucas Turner", email: "lucas.turner@example.com", date: "2025-05-24", amount: 120, status: "Pending", avatarClass: "lavender" },
    { id: "ORD-2041", initials: "OR", customer: "Olivia Reed", email: "olivia.reed@example.com", date: "2025-05-23", amount: 890, status: "Completed", avatarClass: "violet" },
    { id: "ORD-2040", initials: "EB", customer: "Ethan Brooks", email: "ethan.brooks@example.com", date: "2025-05-22", amount: 179.99, status: "Processing", avatarClass: "mint" },
    { id: "ORD-2039", initials: "AG", customer: "Ava Green", email: "ava.green@example.com", date: "2025-05-21", amount: 64, status: "Completed", avatarClass: "coral" },
    { id: "ORD-2038", initials: "LH", customer: "Liam Hayes", email: "liam.hayes@example.com", date: "2025-05-20", amount: 245, status: "Pending", avatarClass: "lavender" },
    { id: "ORD-2037", initials: "SM", customer: "Sofia Miller", email: "sofia.miller@example.com", date: "2025-05-19", amount: 512, status: "Completed", avatarClass: "violet" },
  ],
};

type DashboardDataContextValue = {
  data: DashboardData;
  updateData: (update: (current: DashboardData) => DashboardData) => void;
};

const DashboardDataContext = createContext<DashboardDataContextValue | null>(null);
const storageKey = "metricflow-dashboard-data";

function mergeStoredData(value: unknown): DashboardData {
  if (!value || typeof value !== "object") return defaultDashboardData;
  const stored = value as Partial<DashboardData>;
  return {
    ...defaultDashboardData,
    ...stored,
    periodMetrics: { ...defaultDashboardData.periodMetrics, ...stored.periodMetrics },
    products: Array.isArray(stored.products) ? stored.products : defaultDashboardData.products,
    revenueSources: (() => {
      const incomeRecords = Array.isArray(stored.incomeRecords) ? stored.incomeRecords : [];
      const existing = Array.isArray(stored.revenueSources) ? stored.revenueSources : defaultDashboardData.revenueSources;
      const sources = existing.map((source) => ({ ...source, amount: 0 }));
      for (const record of incomeRecords) {
        if (!record.inLast30Days) continue;
        const source = sources.find((item) => item.name === record.category);
        if (source) source.amount += record.amount;
        else sources.push({ id: `income-${record.id}`, name: record.category, amount: record.amount });
      }
      return sources;
    })(),
    expenses: Array.isArray(stored.expenses) ? stored.expenses : defaultDashboardData.expenses,
    revenuePoints: Array.isArray(stored.revenuePoints) ? stored.revenuePoints : [],
    incomeRecords: Array.isArray(stored.incomeRecords) ? stored.incomeRecords : [],
    expenseRecords: Array.isArray(stored.expenseRecords) ? stored.expenseRecords : [],
    financial: {
      ...defaultDashboardData.financial,
      ...stored.financial,
      income: Array.isArray(stored.incomeRecords)
        ? stored.incomeRecords.filter((record) => record.inLast30Days).reduce((sum, record) => sum + record.amount, 0)
        : 0,
    },
    notes: Array.isArray(stored.notes) ? stored.notes : defaultDashboardData.notes,
    orders: Array.isArray(stored.orders) ? stored.orders : defaultDashboardData.orders,
  };
}

export function DashboardDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(defaultDashboardData);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) {
        const next = mergeStoredData(JSON.parse(stored));
        startTransition(() => setData(next));
      }
    } catch {
      // Keep the built-in sample data if local storage is unavailable.
    }
  }, []);

  function updateData(update: (current: DashboardData) => DashboardData) {
    setData((current) => {
      const next = update(current);
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // The visible app state still updates if browser storage is full or disabled.
      }
      return next;
    });
  }

  return (
    <DashboardDataContext.Provider value={{ data, updateData }}>
      {children}
    </DashboardDataContext.Provider>
  );
}

export function useDashboardData() {
  const context = useContext(DashboardDataContext);
  if (!context) throw new Error("useDashboardData must be used inside DashboardDataProvider");
  return context;
}
