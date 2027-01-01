import type {
  DashboardData,
  ExpenseRecord,
  IncomeRecord,
  OrderRecord,
  ProductRecord,
} from "@/components/dashboard-data/dashboard-data";

export function applyOrderStockChange(
  products: ProductRecord[],
  order: OrderRecord,
  direction: 1 | -1,
): ProductRecord[] {
  return products.map((product) => {
    const productItems = order.items?.filter((item) => item.sku === product.sku) ?? [];
    const quantity = productItems.reduce((total, item) => total + item.quantity, 0);
    if (!quantity) return product;
    return {
      ...product,
      stock: product.stock === undefined ? undefined : Math.max(0, product.stock + quantity * direction),
    };
  });
}

export function applyOrderSalesChange(
  products: ProductRecord[],
  order: OrderRecord,
  direction: 1 | -1,
): ProductRecord[] {
  if (order.status !== "Completed") return products;

  return products.map((product) => {
    const productItems = order.items?.filter((item) => item.sku === product.sku) ?? [];
    const quantity = productItems.reduce((total, item) => total + item.quantity, 0);
    if (!quantity) return product;
    const revenue = productItems.reduce((total, item) => total + item.quantity * item.unitPrice, 0);
    return {
      ...product,
      units: Math.max(0, product.units + quantity * direction),
      revenue: Math.max(0, product.revenue + revenue * direction),
    };
  });
}

export function syncOrderIncome(
  current: DashboardData,
  previousOrder: OrderRecord | undefined,
  nextOrder: OrderRecord,
): { data: DashboardData; order: OrderRecord } {
  const previousIncome = previousOrder?.incomeRecordId
    ? current.incomeRecords.find((record) => record.id === previousOrder.incomeRecordId)
    : undefined;
  let data = current;
  let incomeRecords = current.incomeRecords;
  if (previousIncome) {
    data = changeIncomeTotals(data, previousIncome, -1);
    incomeRecords = incomeRecords.filter((record) => record.id !== previousIncome.id);
  }

  if (nextOrder.status !== "Completed") {
    return {
      data: { ...data, incomeRecords },
      order: { ...nextOrder, incomeRecordId: undefined },
    };
  }

  const income: IncomeRecord = {
    id: previousIncome?.id ?? previousOrder?.incomeRecordId ?? `order-income-${nextOrder.id}`,
    date: nextOrder.date,
    category: "Orders",
    amount: nextOrder.amount,
    paymentMethod: nextOrder.paymentMethod ?? "Other",
    payee: nextOrder.customer,
    details: [`Order ${nextOrder.id}`, nextOrder.details].filter(Boolean).join(" · "),
  };
  data = changeIncomeTotals(data, income, 1);
  incomeRecords = [...incomeRecords, income];
  return {
    data: { ...data, incomeRecords },
    order: { ...nextOrder, incomeRecordId: income.id },
  };
}

export function updateOrderStatus(
  current: DashboardData,
  orderId: string,
  status: OrderRecord["status"],
): DashboardData {
  const previousOrder = current.orders.find((order) => order.id === orderId);
  if (!previousOrder || previousOrder.status === status) return current;
  const nextOrder = { ...previousOrder, status };
  const synced = syncOrderIncome(current, previousOrder, nextOrder);
  let products = synced.data.products;
  if (previousOrder.status === "Completed" && status !== "Completed") {
    products = applyOrderSalesChange(products, previousOrder, -1);
  } else if (previousOrder.status !== "Completed" && status === "Completed") {
    products = applyOrderSalesChange(products, nextOrder, 1);
  }
  return {
    ...synced.data,
    products,
    orders: current.orders.map((order) => order.id === orderId ? synced.order : order),
  };
}

export function deleteOrderWithRelations(current: DashboardData, order: OrderRecord): DashboardData {
  let next = {
    ...current,
    products: applyOrderSalesChange(
      applyOrderStockChange(current.products, order, 1),
      order,
      -1,
    ),
  };
  const linkedIncome = order.incomeRecordId
    ? next.incomeRecords.find((record) => record.id === order.incomeRecordId)
    : undefined;
  if (linkedIncome) {
    next = changeIncomeTotals(next, linkedIncome, -1);
    next = { ...next, incomeRecords: next.incomeRecords.filter((record) => record.id !== linkedIncome.id) };
  }
  return { ...next, orders: next.orders.filter((item) => item.id !== order.id) };
}

export function calculateNetIncome(income: number, expenses: number) {
  return income - expenses;
}

export function buildRevenuePoints(records: IncomeRecord[]) {
  const totalsByDate = new Map<string, number>();
  for (const record of records) {
    totalsByDate.set(
      record.date,
      (totalsByDate.get(record.date) ?? 0) + record.amount,
    );
  }

  return [...totalsByDate]
    .map(([date, revenue]) => ({ id: `revenue-${date}`, date, revenue }))
    .sort((first, second) => first.date.localeCompare(second.date));
}

export function changeIncomeTotals(
  current: DashboardData,
  record: IncomeRecord,
  direction: 1 | -1,
): DashboardData {
  const delta = record.amount * direction;
  let revenueSources = current.revenueSources;
  const source = revenueSources.find((item) => item.name === record.category);
  if (source) {
    revenueSources = revenueSources
      .map((item) =>
        item.id === source.id
          ? { ...item, amount: Math.max(0, item.amount + delta) }
          : item,
      )
      .filter((item) => item.amount > 0 || item.id.startsWith("source-"));
  } else if (direction > 0) {
    revenueSources = [
      ...revenueSources,
      { id: `income-${record.id}`, name: record.category, amount: record.amount },
    ];
  }

  const point = current.revenuePoints.find((item) => item.date === record.date);
  const nextPointAmount = (point?.revenue ?? 0) + delta;
  const revenuePoints = point
    ? current.revenuePoints
        .map((item) =>
          item.date === record.date ? { ...item, revenue: nextPointAmount } : item,
        )
        .filter((item) => item.revenue > 0)
    : direction > 0
      ? [
          ...current.revenuePoints,
          { id: `revenue-${record.date}`, date: record.date, revenue: record.amount },
        ].sort((first, second) => first.date.localeCompare(second.date))
      : current.revenuePoints;

  const financial = {
    ...current.financial,
    income: Math.max(0, current.financial.income + delta),
  };

  return {
    ...current,
    financial: {
      ...financial,
      netIncome: calculateNetIncome(financial.income, financial.expenses),
    },
    revenueSources,
    revenuePoints,
  };
}

export function changeExpenseTotals(
  current: DashboardData,
  record: ExpenseRecord,
  direction: 1 | -1,
): DashboardData {
  const delta = record.amount * direction;
  const category = current.expenses.find((item) => item.name === record.category);
  const expenses = category
    ? current.expenses.map((item) =>
        item.id === category.id
          ? { ...item, amount: Math.max(0, item.amount + delta) }
          : item,
      )
    : direction > 0
      ? [
          ...current.expenses,
          { id: `expense-${record.id}`, name: record.category, amount: record.amount },
        ]
      : current.expenses;

  const financial = {
    ...current.financial,
    expenses: Math.max(0, current.financial.expenses + delta),
  };

  return {
    ...current,
    financial: {
      ...financial,
      netIncome: calculateNetIncome(financial.income, financial.expenses),
    },
    expenses,
  };
}

