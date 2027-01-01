"use client";

import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { buildRevenuePoints, calculateNetIncome } from "@/lib/dashboard-transactions";
import { saveWorkspaceSection } from "@/app/admin/actions";
export type OrderStatus = "Completed" | "Processing" | "Pending";

export type ProductRecord = {
  name: string;
  category: string;
  sku: string;
  units: number;
  revenue: number;
  change: string;
  price?: number;
  stock?: number;
  description?: string;
};
export type CustomerRecord = { id: string; name: string; email: string; phone: string; company: string };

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
  financial: {
    income: number;
    expenses: number;
    netIncome: number;
  };
  products: ProductRecord[];
  customers: CustomerRecord[];
  revenueSources: RevenueSourceRecord[];
  expenses: ExpenseCategoryRecord[];
  revenuePoints: RevenuePoint[];
  incomeRecords: IncomeRecord[];
  expenseRecords: ExpenseRecord[];
  notes: AdminNote[];
  orders: OrderRecord[];
};

export const defaultDashboardData: DashboardData = {
  financial: { income: 0, expenses: 0, netIncome: 0 },
  products: [
    { name: "Everyday backpack", category: "Accessories", sku: "BP-104", units: 284, revenue: 8520, change: "+18.4%" },
    { name: "Ceramic travel mug", category: "Home & living", sku: "MG-208", units: 216, revenue: 6264, change: "+9.6%" },
    { name: "Insulated bottle", category: "Accessories", sku: "BT-310", units: 192, revenue: 5760, change: "−2.3%" },
    { name: "Canvas weekend tote", category: "Bags", sku: "BG-022", units: 168, revenue: 5040, change: "+6.1%" },
  ],
  customers: [],
  revenueSources: [
    { id: "source-online", name: "Online store", amount: 0 },
    { id: "source-marketplace", name: "Marketplace", amount: 0 },
    { id: "source-retail", name: "Retail / in person", amount: 0 },
  ],
  expenses: [
    { id: "expense-inventory", name: "Inventory & supplies", amount: 0 },
    { id: "expense-marketing", name: "Marketing", amount: 0 },
    { id: "expense-fees", name: "Fees & shipping", amount: 0 },
    { id: "expense-refunds", name: "Refunds & adjustments", amount: 0 },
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
  persistence: "saved" | "saving" | "error";
};

const DashboardDataContext = createContext<DashboardDataContextValue | null>(null);
const storageKey = "metricflow-dashboard-data";

function mergeStoredData(value: unknown): DashboardData {
  if (!value || typeof value !== "object") return defaultDashboardData;
  const stored = value as Partial<DashboardData>;
  const storedIncomeRecords = Array.isArray(stored.incomeRecords)
    ? stored.incomeRecords
    : [];
  const storedExpenseRecords = Array.isArray(stored.expenseRecords)
    ? stored.expenseRecords
    : [];
  const incomeRecords = storedIncomeRecords;
  const expenseRecords = storedExpenseRecords;

  const storedExpenses = Array.isArray(stored.expenses)
    ? stored.expenses
    : defaultDashboardData.expenses;
  const expenses = storedExpenses.map((category) => ({
    ...category,
    amount: 0,
  }));
  for (const record of expenseRecords) {
    const category = expenses.find((item) => item.name === record.category);
    if (category) {
      category.amount += record.amount;
    } else {
      expenses.push({
        id: `expense-${record.id}`,
        name: record.category,
        amount: record.amount,
      });
    }
  }

  return {
    ...defaultDashboardData,
    ...stored,
    products: Array.isArray(stored.products) ? stored.products : defaultDashboardData.products,
    customers: Array.isArray(stored.customers) ? stored.customers : [],
    revenueSources: (() => {
      const existing = Array.isArray(stored.revenueSources) ? stored.revenueSources : defaultDashboardData.revenueSources;
      const sources = existing.map((source) => ({ ...source, amount: 0 }));
      for (const record of incomeRecords) {
        const source = sources.find((item) => item.name === record.category);
        if (source) source.amount += record.amount;
        else sources.push({ id: `income-${record.id}`, name: record.category, amount: record.amount });
      }
      return sources;
    })(),
    expenses,
    revenuePoints: buildRevenuePoints(incomeRecords),
    incomeRecords,
    expenseRecords,
    financial: (() => {
      const financial = {
        ...defaultDashboardData.financial,
        ...stored.financial,
        income: incomeRecords
          .reduce((sum, record) => sum + record.amount, 0),
        expenses: expenseRecords.reduce((sum, record) => sum + record.amount, 0),
      };

      return {
        ...financial,
        netIncome: calculateNetIncome(financial.income, financial.expenses),
      };
    })(),
    notes: Array.isArray(stored.notes) ? stored.notes : defaultDashboardData.notes,
    orders: Array.isArray(stored.orders) ? stored.orders : defaultDashboardData.orders,
  };
}

export function DashboardDataProvider({ children, initialData = null }: { children: ReactNode; initialData?: unknown }) {
  const [data, setData] = useState(() => initialData ? mergeStoredData(initialData) : defaultDashboardData);
  const dataRef = useRef(data);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const [persistence, setPersistence] = useState<"saved" | "saving" | "error">("saved");

  useEffect(() => {
    if (initialData) return;
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) {
        const next = mergeStoredData(JSON.parse(stored));
        dataRef.current = next;
        startTransition(() => setData(next));
        saveQueue.current = saveQueue.current.then(async () => {
          const result = await saveWorkspaceSection("dashboard", next);
          setPersistence(result.success ? "saved" : "error");
          if (result.success) window.localStorage.removeItem(storageKey);
        }).catch(() => setPersistence("error"));
      }
    } catch {
      // Keep the server-provided workspace if legacy browser data is unavailable.
    }
  }, [initialData]);

  const updateData = useCallback((update: (current: DashboardData) => DashboardData) => {
    const next = update(dataRef.current);
    dataRef.current = next;
    setData(next);
    setPersistence("saving");
    saveQueue.current = saveQueue.current.then(async () => {
      const result = await saveWorkspaceSection("dashboard", next);
      setPersistence(result.success ? "saved" : "error");
    }).catch(() => setPersistence("error"));
  }, []);

  const contextValue = useMemo(() => ({ data, updateData, persistence }), [data, updateData, persistence]);

  return (
    <DashboardDataContext.Provider value={contextValue}>
      {children}
    </DashboardDataContext.Provider>
  );
}

export function useDashboardData() {
  const context = useContext(DashboardDataContext);
  if (!context) throw new Error("useDashboardData must be used inside DashboardDataProvider");
  return context;
}
