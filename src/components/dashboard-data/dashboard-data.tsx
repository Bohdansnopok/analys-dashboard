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
export type WorkspaceNotificationRead = string;
export type OrderLineItem = {
  sku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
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
  items?: OrderLineItem[];
  paymentMethod?: string;
  channel?: string;
  details?: string;
  incomeRecordId?: string;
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
  readNotificationIds: WorkspaceNotificationRead[];
};

export const defaultDashboardData: DashboardData = {
  financial: { income: 0, expenses: 0, netIncome: 0 },
  products: [],
  customers: [],
  revenueSources: [
    { id: "source-orders", name: "Orders", amount: 0 },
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
  notes: [],
  orders: [],
  readNotificationIds: [],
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
  const storedIncomeRecords = Array.isArray(stored.incomeRecords) ? stored.incomeRecords : [];
  const storedExpenseRecords = Array.isArray(stored.expenseRecords)
    ? stored.expenseRecords
    : [];
  const expenseRecords = storedExpenseRecords;
  const storedOrders = Array.isArray(stored.orders) ? stored.orders : [];
  const incomeRecordsById = new Map(
    storedIncomeRecords.map((record) => [record.id, record]),
  );
  const migratedIncomeRecords = [...storedIncomeRecords];
  const migratedOrders = storedOrders.map((order) => {
    const linkedIncome = order.incomeRecordId
      ? incomeRecordsById.get(order.incomeRecordId)
      : undefined;
    const incomeId =
      linkedIncome?.id ??
      migratedIncomeRecords.find(
        (record) =>
          record.details?.includes(`Order ${order.id}`) ||
          (record.id === `order-income-${order.id}`),
      )?.id ??
      `order-income-${order.id}`;
    const existingIncome = incomeRecordsById.get(incomeId);
    const income: IncomeRecord =
      existingIncome
        ? { ...existingIncome, category: "Orders", date: order.date, amount: order.amount, payee: order.customer }
        : {
            id: incomeId,
            date: order.date,
            category: "Orders",
            amount: order.amount,
            paymentMethod: order.paymentMethod ?? "Other",
            payee: order.customer,
            details: [`Order ${order.id}`, order.details].filter(Boolean).join(" · "),
          };

    if (!existingIncome) migratedIncomeRecords.push(income);
    else {
      const index = migratedIncomeRecords.findIndex((record) => record.id === incomeId);
      if (index >= 0) migratedIncomeRecords[index] = income;
    }
    incomeRecordsById.set(incomeId, income);
    return { ...order, incomeRecordId: incomeId };
  });
  const incomeRecords = migratedIncomeRecords.map((record) =>
    record.id.startsWith("order-income-") ? { ...record, category: "Orders" } : record,
  );
  const products = (Array.isArray(stored.products) ? stored.products : []).map((product) => {
    const completedItems = migratedOrders
      .filter((order) => order.status === "Completed")
      .flatMap((order) => order.items ?? [])
      .filter((item) => item.sku === product.sku);
    return {
      ...product,
      units: completedItems.reduce((total, item) => total + item.quantity, 0),
      revenue: completedItems.reduce(
        (total, item) => total + item.quantity * item.unitPrice,
        0,
      ),
    };
  });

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
    products,
    customers: Array.isArray(stored.customers) ? stored.customers : [],
    revenueSources: (() => {
      const existing = Array.isArray(stored.revenueSources) ? stored.revenueSources : defaultDashboardData.revenueSources;
      const sources = existing.map((source) => ({ ...source, amount: 0 }));
      for (const record of incomeRecords) {
        const source = sources.find((item) => item.name === record.category);
        if (source) source.amount += record.amount;
        else sources.push({ id: `income-${record.id}`, name: record.category, amount: record.amount });
      }
      if (!sources.some((source) => source.name === "Orders")) {
        sources.unshift({ id: "source-orders", name: "Orders", amount: 0 });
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
    orders: migratedOrders,
    readNotificationIds: Array.isArray(stored.readNotificationIds) ? stored.readNotificationIds : [],
  };
}

export function DashboardDataProvider({ children, initialData = null }: { children: ReactNode; initialData?: unknown }) {
  const [data, setData] = useState(() => initialData ? mergeStoredData(initialData) : defaultDashboardData);
  const dataRef = useRef(data);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const [persistence, setPersistence] = useState<"saved" | "saving" | "error">("saved");

  useEffect(() => {
    if (initialData) {
      saveQueue.current = saveQueue.current
        .then(async () => {
          const result = await saveWorkspaceSection("dashboard", dataRef.current);
          setPersistence(result.success ? "saved" : "error");
        })
        .catch(() => setPersistence("error"));
      return;
    }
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
