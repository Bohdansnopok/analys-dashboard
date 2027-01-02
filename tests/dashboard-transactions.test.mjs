import assert from "node:assert/strict";
import test from "node:test";
import { syncOrderIncome } from "../src/lib/dashboard-transactions.ts";

const emptyDashboard = {
  financial: { income: 0, expenses: 0, netIncome: 0 },
  products: [],
  customers: [],
  revenueSources: [],
  expenses: [],
  revenuePoints: [],
  incomeRecords: [],
  expenseRecords: [],
  notes: [],
  orders: [],
  readNotificationIds: [],
};

const order = {
  id: "ORD-1",
  initials: "LR",
  customer: "Local Reviewer",
  email: "reviewer@example.invalid",
  date: "2027-01-02",
  amount: 125,
  status: "Pending",
  avatarClass: "lavender",
};

test("pending and processing orders do not count as income", () => {
  const pending = syncOrderIncome(emptyDashboard, undefined, order);
  const processing = syncOrderIncome(pending.data, pending.order, {
    ...pending.order,
    status: "Processing",
  });

  assert.equal(processing.data.financial.income, 0);
  assert.equal(processing.data.incomeRecords.length, 0);
  assert.equal(processing.order.incomeRecordId, undefined);
});

test("completed orders add income and reopening removes it", () => {
  const completed = syncOrderIncome(emptyDashboard, undefined, {
    ...order,
    status: "Completed",
  });
  const edited = syncOrderIncome(completed.data, completed.order, {
    ...completed.order,
    amount: 150,
  });

  assert.equal(edited.data.financial.income, 150);
  assert.equal(edited.data.incomeRecords.length, 1);
  assert.equal(edited.data.incomeRecords[0].amount, 150);

  const reopened = syncOrderIncome(edited.data, edited.order, {
    ...edited.order,
    status: "Pending",
  });

  assert.equal(reopened.data.financial.income, 0);
  assert.equal(reopened.data.incomeRecords.length, 0);
  assert.equal(reopened.order.incomeRecordId, undefined);
});
