"use client";

import {
  useDashboardData,
  type DashboardData,
  type ExpenseRecord,
  type ExpenseCategoryRecord,
  type IncomeRecord,
  type ReportPeriod,
} from "@/components/dashboard-data/dashboard-data";
import { useEffect, useState, type FormEvent } from "react";
import AdminOrderTable from "./orders-table";
import "../admin.css";

const currency = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);

function changeIncomeTotals(current: DashboardData, record: IncomeRecord, direction: 1 | -1): DashboardData {
  const delta = record.amount * direction;
  const periodMetrics = { ...current.periodMetrics };
  for (const period of record.periods) {
    periodMetrics[period] = {
      ...periodMetrics[period],
      revenue: Math.max(0, periodMetrics[period].revenue + delta),
    };
  }

  let revenueSources = current.revenueSources;
  if (record.inLast30Days) {
    const source = revenueSources.find((item) => item.name === record.category);
    if (source) {
      revenueSources = revenueSources.map((item) => item.id === source.id
        ? { ...item, amount: Math.max(0, item.amount + delta) }
        : item);
    } else if (direction > 0) {
      revenueSources = [...revenueSources, { id: `income-${record.id}`, name: record.category, amount: record.amount }];
    }
  }

  const point = current.revenuePoints.find((item) => item.date === record.date);
  const nextPointAmount = (point?.revenue ?? 0) + delta;
  const revenuePoints = point
    ? current.revenuePoints.map((item) => item.date === record.date ? { ...item, revenue: nextPointAmount } : item).filter((item) => item.revenue > 0)
    : direction > 0
      ? [...current.revenuePoints, { id: `revenue-${record.date}`, date: record.date, revenue: record.amount }].sort((a, b) => a.date.localeCompare(b.date))
      : current.revenuePoints;

  return {
    ...current,
    financial: record.inLast30Days
      ? { ...current.financial, income: Math.max(0, current.financial.income + delta) }
      : current.financial,
    periodMetrics,
    revenueSources,
    revenuePoints,
  };
}

function changeExpenseTotals(current: DashboardData, record: ExpenseRecord, direction: 1 | -1): DashboardData {
  if (!record.inLast30Days) return current;
  const delta = record.amount * direction;
  const category = current.expenses.find((item) => item.name === record.category);
  const expenses = category
    ? current.expenses.map((item) => item.id === category.id
      ? { ...item, amount: Math.max(0, item.amount + delta) }
      : item)
    : direction > 0
      ? [...current.expenses, { id: `expense-${record.id}`, name: record.category, amount: record.amount }]
      : current.expenses;
  return {
    ...current,
    financial: { ...current.financial, expenses: Math.max(0, current.financial.expenses + delta) },
    expenses,
  };
}

function periodsForIncomeDate(dateValue: string): { periods: ReportPeriod[]; inLast30Days: boolean } {
  const transactionDate = new Date(`${dateValue}T12:00:00`);
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startOfTransaction = new Date(transactionDate.getFullYear(), transactionDate.getMonth(), transactionDate.getDate());
  const daysAgo = Math.floor((startOfToday.getTime() - startOfTransaction.getTime()) / 86_400_000);
  const periods: ReportPeriod[] = [];
  if (daysAgo >= 0 && daysAgo < 7) periods.push("Last 7 days");
  if (daysAgo >= 0 && daysAgo < 30) periods.push("Last 30 days");
  if (daysAgo >= 0 && daysAgo < 90) periods.push("Last 90 days");
  if (transactionDate.getFullYear() === today.getFullYear()) periods.push("This year");
  return { periods, inLast30Days: daysAgo >= 0 && daysAgo < 30 };
}

export default function AdminPage() {
  const { data, updateData } = useDashboardData();
  const income = data.financial.income;
  const expenses = data.financial.expenses;
  const net = data.financial.netIncome;
  const customers = Array.from(
    new Map(data.orders.map((order) => [order.email, order])).values(),
  );
  const [editingIncomeId, setEditingIncomeId] = useState<string | null>(null);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [selectedIncome, setSelectedIncome] = useState<IncomeRecord | null>(null);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseRecord | null>(null);
  const [selectedExpenseCategory, setSelectedExpenseCategory] = useState<ExpenseCategoryRecord | null>(null);
  const [incomeDate, setIncomeDate] = useState("");
  const [incomeCategory, setIncomeCategory] = useState(data.revenueSources[0]?.name ?? "Other income");
  const [incomeAmount, setIncomeAmount] = useState("");
  const [incomePaymentMethod, setIncomePaymentMethod] = useState("Card");
  const [incomePayee, setIncomePayee] = useState("");
  const [incomeDetails, setIncomeDetails] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [expenseCategory, setExpenseCategory] = useState(data.expenses[0]?.name ?? "Other expense");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expensePaymentMethod, setExpensePaymentMethod] = useState("Card");
  const [expensePayee, setExpensePayee] = useState("");
  const [expenseDetails, setExpenseDetails] = useState("");
  const incomeRecords = [...data.incomeRecords].sort((first, second) => second.date.localeCompare(first.date));
  const expenseRecords = [...data.expenseRecords].sort((first, second) => second.date.localeCompare(first.date));

  useEffect(() => {
    if (!selectedIncome && !selectedExpense && !selectedExpenseCategory) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedIncome(null);
        setSelectedExpense(null);
        setSelectedExpenseCategory(null);
      }
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [selectedIncome, selectedExpense, selectedExpenseCategory]);

  function saveOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const customer = String(form.get("customer")).trim();
    const maxOrderNumber = Math.max(2048, ...data.orders.map((order) => Number(order.id.replace(/\D/g, "")) || 0));
    const id = String(form.get("orderId")).trim() || `ORD-${maxOrderNumber + 1}`;
    const initials = customer.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
    const order = {
      id,
      initials,
      customer,
      email: String(form.get("email")),
      date: String(form.get("date")),
      amount: Number(form.get("amount")) || 0,
      status: String(form.get("status")) as "Pending" | "Processing" | "Completed",
      avatarClass: "lavender",
      paymentMethod: String(form.get("paymentMethod")),
      channel: String(form.get("channel")),
      details: String(form.get("details") ?? "").trim(),
    };
    updateData((current) => ({ ...current, orders: [order, ...current.orders.filter((item) => item.id !== id)] }));
    event.currentTarget.reset();
  }

  function resetIncomeForm() {
    setEditingIncomeId(null);
    setIncomeDate("");
    setIncomeCategory(data.revenueSources[0]?.name ?? "Other income");
    setIncomeAmount("");
    setIncomePaymentMethod("Card");
    setIncomePayee("");
    setIncomeDetails("");
  }

  function saveIncome(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(incomeAmount);
    if (!incomeDate || !Number.isFinite(amount) || amount <= 0) return;
    const scope = periodsForIncomeDate(incomeDate);
    const nextRecord: IncomeRecord = {
      id: editingIncomeId ?? crypto.randomUUID(),
      date: incomeDate,
      category: incomeCategory.trim(),
      amount,
      paymentMethod: incomePaymentMethod,
      payee: incomePayee.trim(),
      details: incomeDetails.trim(),
      periods: scope.periods,
      inLast30Days: scope.inLast30Days,
    };
    updateData((current) => {
      const previous = editingIncomeId
        ? current.incomeRecords.find((record) => record.id === editingIncomeId)
        : undefined;
      const withoutPrevious = previous ? changeIncomeTotals(current, previous, -1) : current;
      const withUpdatedTotals = changeIncomeTotals(withoutPrevious, nextRecord, 1);
      return {
        ...withUpdatedTotals,
        incomeRecords: previous
          ? current.incomeRecords.map((record) => record.id === previous.id ? nextRecord : record)
          : [nextRecord, ...current.incomeRecords],
      };
    });
    resetIncomeForm();
  }

  function editIncome(record: IncomeRecord) {
    setSelectedIncome(null);
    setEditingIncomeId(record.id);
    setIncomeDate(record.date);
    setIncomeCategory(record.category);
    setIncomeAmount(String(record.amount));
    setIncomePaymentMethod(record.paymentMethod);
    setIncomePayee(record.payee);
    setIncomeDetails(record.details);
    document.getElementById("income-entry-title")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function removeIncome(id: string) {
    setSelectedIncome(null);
    updateData((current) => {
      const record = current.incomeRecords.find((item) => item.id === id);
      if (!record) return current;
      const changed = changeIncomeTotals(current, record, -1);
      return { ...changed, incomeRecords: current.incomeRecords.filter((item) => item.id !== id) };
    });
    if (editingIncomeId === id) resetIncomeForm();
  }

  function resetExpenseForm() {
    setEditingExpenseId(null);
    setExpenseDate("");
    setExpenseCategory(data.expenses[0]?.name ?? "Other expense");
    setExpenseAmount("");
    setExpensePaymentMethod("Card");
    setExpensePayee("");
    setExpenseDetails("");
  }

  function saveExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(expenseAmount);
    if (!expenseDate || !Number.isFinite(amount) || amount <= 0) return;
    const nextRecord: ExpenseRecord = {
      id: editingExpenseId ?? crypto.randomUUID(),
      date: expenseDate,
      category: expenseCategory.trim(),
      amount,
      paymentMethod: expensePaymentMethod,
      payee: expensePayee.trim(),
      details: expenseDetails.trim(),
      periods: periodsForIncomeDate(expenseDate).periods,
      inLast30Days: periodsForIncomeDate(expenseDate).inLast30Days,
    };
    updateData((current) => {
      const previous = editingExpenseId
        ? current.expenseRecords.find((record) => record.id === editingExpenseId)
        : undefined;
      const withoutPrevious = previous ? changeExpenseTotals(current, previous, -1) : current;
      const withUpdatedTotals = changeExpenseTotals(withoutPrevious, nextRecord, 1);
      return {
        ...withUpdatedTotals,
        expenseRecords: previous
          ? current.expenseRecords.map((record) => record.id === previous.id ? nextRecord : record)
          : [nextRecord, ...current.expenseRecords],
      };
    });
    resetExpenseForm();
  }

  function editExpense(record: ExpenseRecord) {
    setSelectedExpense(null);
    setEditingExpenseId(record.id);
    setExpenseDate(record.date);
    setExpenseCategory(record.category);
    setExpenseAmount(String(record.amount));
    setExpensePaymentMethod(record.paymentMethod);
    setExpensePayee(record.payee);
    setExpenseDetails(record.details);
    document.getElementById("expense-entry-title")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function removeExpense(id: string) {
    setSelectedExpense(null);
    updateData((current) => {
      const record = current.expenseRecords.find((item) => item.id === id);
      if (!record) return current;
      const changed = changeExpenseTotals(current, record, -1);
      return { ...changed, expenseRecords: current.expenseRecords.filter((item) => item.id !== id) };
    });
    if (editingExpenseId === id) resetExpenseForm();
  }

  function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const note = {
      id: crypto.randomUUID(),
      recordType: String(form.get("recordType")),
      relatedRecord: String(form.get("relatedRecord")).trim(),
      body: String(form.get("body")).trim(),
      createdAt: Date.now(),
      createdBy: "admin",
    };
    if (!note.body) return;
    updateData((current) => ({ ...current, notes: [note, ...current.notes] }));
    event.currentTarget.reset();
  }

  return (
    <div className="container admin-workspace">
      <header className="admin-workspace__heading">
        <div className="admin-workspace__title">
          <span className="admin-workspace__eyebrow">MetricFlow · Workspace management</span>
          <div>
            <h2>Records</h2>
            <p>Add individual business records. Dashboard totals are shown as an overview.</p>
          </div>
        </div>
        <span className="badge is-neutral">Saved in this browser</span>
      </header>

      <section className="admin-workspace__summary" aria-label="Current overview">
        <article className="metric-card admin-workspace__metric">
          <span className="metric-label">Income overview</span>
          <strong className="metric-value">{currency(income)}</strong>
          <span className="admin-workspace__metric-note">Calculated dashboard figure</span>
        </article>
        <article className="metric-card admin-workspace__metric">
          <span className="metric-label">Expense overview</span>
          <strong className="metric-value">{currency(expenses)}</strong>
          <span className="admin-workspace__metric-note">Across {data.expenses.length} categories</span>
        </article>
        <article className="metric-card admin-workspace__metric">
          <span className="metric-label">Net overview</span>
          <strong className="metric-value">{currency(net)}</strong>
          <span className="admin-workspace__metric-note">Income minus expenses</span>
        </article>
        <article className="metric-card admin-workspace__metric">
          <span className="metric-label">Orders</span>
          <strong className="metric-value">{data.orders.length}</strong>
          <span className="admin-workspace__metric-note">Individual order records</span>
        </article>
      </section>

      <section className="panel admin-record-panel" aria-labelledby="income-entry-title">
        <div className="admin-section-heading">
          <div>
            <h3 id="income-entry-title">Add income</h3>
            <p>Save each incoming payment as its own record. Totals update from the entry.</p>
          </div>
          <span className="admin-required-note">* Required</span>
        </div>
        <form className="admin-record-form" onSubmit={saveIncome}>
          <label className="admin-order-field">
            <span>Category <b>*</b></span>
            <select className="field" value={incomeCategory} onChange={(event) => setIncomeCategory(event.target.value)}>
              {data.revenueSources.map((source) => <option key={source.id} value={source.name}>{source.name}</option>)}
              <option value="Other income">Other income</option>
            </select>
          </label>
          <label className="admin-order-field">
            <span>Amount <b>*</b></span>
            <input className="field" type="number" min="0.01" step="0.01" placeholder="0.00" value={incomeAmount} onChange={(event) => setIncomeAmount(event.target.value)} required />
          </label>
          <label className="admin-order-field">
            <span>Date <b>*</b></span>
            <input className="field" type="date" value={incomeDate} onChange={(event) => setIncomeDate(event.target.value)} required />
          </label>
          <label className="admin-order-field">
            <span>Payment method</span>
            <select className="field" value={incomePaymentMethod} onChange={(event) => setIncomePaymentMethod(event.target.value)}>
              <option>Card</option><option>Cash</option><option>Bank transfer</option><option>Marketplace payout</option><option>Other</option>
            </select>
          </label>
          <label className="admin-order-field">
            <span>Customer or payer</span>
            <input className="field" placeholder="Name or business" value={incomePayee} onChange={(event) => setIncomePayee(event.target.value)} />
          </label>
          <label className="admin-order-field admin-order-field--wide">
            <span>Description</span>
            <textarea className="field admin-order-notes" rows={2} placeholder="What was this payment for?" value={incomeDetails} onChange={(event) => setIncomeDetails(event.target.value)} />
          </label>
          <div className="admin-order-form__actions">
            {editingIncomeId && <button className="button" type="button" onClick={resetIncomeForm}>Cancel edit</button>}
            <button className="button" type="reset" onClick={resetIncomeForm}>Clear form</button>
            <button className="button is-primary" type="submit">{editingIncomeId ? "Save income" : "Add income"}</button>
          </div>
        </form>
      </section>

      <section className="panel admin-record-panel" aria-labelledby="expense-entry-title">
        <div className="admin-section-heading">
          <div>
            <h3 id="expense-entry-title">Add expense</h3>
            <p>Save each outgoing payment with its category and details.</p>
          </div>
          <span className="admin-required-note">* Required</span>
        </div>
        <form className="admin-record-form" onSubmit={saveExpense}>
          <label className="admin-order-field">
            <span>Category <b>*</b></span>
            <select className="field" value={expenseCategory} onChange={(event) => setExpenseCategory(event.target.value)}>
              {data.expenses.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              <option value="Other expense">Other expense</option>
            </select>
          </label>
          <label className="admin-order-field">
            <span>Amount <b>*</b></span>
            <input className="field" type="number" min="0.01" step="0.01" placeholder="0.00" value={expenseAmount} onChange={(event) => setExpenseAmount(event.target.value)} required />
          </label>
          <label className="admin-order-field">
            <span>Date <b>*</b></span>
            <input className="field" type="date" value={expenseDate} onChange={(event) => setExpenseDate(event.target.value)} required />
          </label>
          <label className="admin-order-field">
            <span>Payment method</span>
            <select className="field" value={expensePaymentMethod} onChange={(event) => setExpensePaymentMethod(event.target.value)}>
              <option>Card</option><option>Cash</option><option>Bank transfer</option><option>Other</option>
            </select>
          </label>
          <label className="admin-order-field">
            <span>Vendor or recipient</span>
            <input className="field" placeholder="Name or business" value={expensePayee} onChange={(event) => setExpensePayee(event.target.value)} />
          </label>
          <label className="admin-order-field admin-order-field--wide">
            <span>Description</span>
            <textarea className="field admin-order-notes" rows={2} placeholder="What was this payment for?" value={expenseDetails} onChange={(event) => setExpenseDetails(event.target.value)} />
          </label>
          <div className="admin-order-form__actions">
            {editingExpenseId && <button className="button" type="button" onClick={resetExpenseForm}>Cancel edit</button>}
            <button className="button" type="reset" onClick={resetExpenseForm}>Clear form</button>
            <button className="button is-primary" type="submit">{editingExpenseId ? "Save expense" : "Add expense"}</button>
          </div>
        </form>
      </section>

      <section className="admin-data-grid" aria-label="Record lists and summaries">
        <article className="panel admin-data-card admin-data-card--wide">
          <div className="admin-data-card__heading">
            <div>
              <h4>Income records</h4>
              <p>Individual entries used in income totals, categories and the revenue chart.</p>
            </div>
          </div>
          <div className="table-scroll admin-data-table-wrap">
            <table className="data-table admin-data-table admin-transaction-table">
              <thead><tr><th>Date</th><th>Category</th><th>Details</th><th>Method</th><th>Amount</th><th>Action</th></tr></thead>
              <tbody>
                {incomeRecords.map((record) => (
                  <tr key={record.id}>
                    <td data-label="Date">{new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${record.date}T00:00:00Z`))}</td>
                    <td data-label="Category"><button className="admin-income-record-trigger" type="button" onClick={() => setSelectedIncome(record)}>{record.category}</button></td>
                    <td data-label="Details">{[record.payee, record.details].filter(Boolean).join(" · ") || "—"}</td>
                    <td data-label="Method">{record.paymentMethod}</td>
                    <td className="numeric" data-label="Amount">{currency(record.amount)}</td>
                    <td data-label="Action"><div className="admin-record-actions"><button className="button admin-data-row-action" type="button" onClick={() => editIncome(record)}>Edit</button><button className="button admin-data-row-action" type="button" onClick={() => removeIncome(record.id)}>Delete</button></div></td>
                  </tr>
                ))}
                {incomeRecords.length === 0 && <tr><td className="admin-order-empty" colSpan={6}>No individual income records yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel admin-data-card admin-data-card--wide">
          <div className="admin-data-card__heading">
            <div>
              <h4>Expense records</h4>
              <p>Individual entries update the expense total and category breakdown.</p>
            </div>
          </div>
          <div className="table-scroll admin-data-table-wrap">
            <table className="data-table admin-data-table admin-transaction-table">
              <thead><tr><th>Date</th><th>Category</th><th>Details</th><th>Method</th><th>Amount</th><th>Action</th></tr></thead>
              <tbody>
                {expenseRecords.map((record) => (
                  <tr key={record.id}>
                    <td data-label="Date">{new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${record.date}T00:00:00Z`))}</td>
                    <td data-label="Category"><button className="admin-income-record-trigger" type="button" onClick={() => setSelectedExpense(record)}>{record.category}</button></td>
                    <td data-label="Details">{[record.payee, record.details].filter(Boolean).join(" · ") || "—"}</td>
                    <td data-label="Method">{record.paymentMethod}</td>
                    <td className="numeric" data-label="Amount">{currency(record.amount)}</td>
                    <td data-label="Action"><div className="admin-record-actions"><button className="button admin-data-row-action" type="button" onClick={() => editExpense(record)}>Edit</button><button className="button admin-data-row-action" type="button" onClick={() => removeExpense(record.id)}>Delete</button></div></td>
                  </tr>
                ))}
                {expenseRecords.length === 0 && <tr><td className="admin-order-empty" colSpan={6}>No individual expense records yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel admin-data-card">
          <div className="admin-data-card__heading">
            <div><h4>Expense categories</h4><p>Overview based on current category figures</p></div>
          </div>
          <div className="admin-data-list">
            {data.expenses.map((item) => (
              <div className="admin-data-list__row" key={item.id}>
                <button className="admin-income-record-trigger" type="button" onClick={() => setSelectedExpenseCategory(item)}>{item.name}</button><strong>{currency(item.amount)}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="panel admin-data-card">
          <div className="admin-data-card__heading">
            <div><h4>Income categories</h4><p>Overview based on current category figures</p></div>
          </div>
          <div className="admin-data-list">
            {data.revenueSources.map((item) => (
              <div className="admin-data-list__row" key={item.id}>
                <span>{item.name}</span><strong>{currency(item.amount)}</strong>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="panel admin-record-panel" aria-labelledby="product-record-title">
        <div className="admin-section-heading">
          <div><h3 id="product-record-title">Add product</h3><p>Enter one product and its catalog details.</p></div>
          <span className="admin-required-note">* Required</span>
        </div>
        <form className="admin-record-form">
          <label className="admin-order-field"><span>Product name <b>*</b></span><input className="field" placeholder="Product name" required /></label>
          <label className="admin-order-field"><span>SKU <b>*</b></span><input className="field" placeholder="SKU-001" required /></label>
          <label className="admin-order-field"><span>Category <b>*</b></span><input className="field" placeholder="Category" required /></label>
          <label className="admin-order-field"><span>Unit price <b>*</b></span><input className="field" type="number" min="0" step="0.01" placeholder="0.00" required /></label>
          <label className="admin-order-field"><span>Stock quantity <b>*</b></span><input className="field" type="number" min="0" step="1" placeholder="0" required /></label>
          <label className="admin-order-field admin-order-field--wide"><span>Description</span><textarea className="field admin-order-notes" rows={2} placeholder="Product details" /></label>
          <div className="admin-order-form__actions"><button className="button" type="reset">Clear form</button><button className="button is-primary" type="button">Add product</button></div>
        </form>
        <div className="table-scroll admin-data-table-wrap admin-record-table-spacer">
          <table className="data-table admin-data-table admin-product-table">
            <thead><tr><th>Product</th><th>Category</th><th>SKU</th><th>Units sold</th><th>Revenue</th><th>Change</th></tr></thead>
            <tbody>{data.products.map((product) => (
              <tr key={product.sku}>
                <td data-label="Product"><strong>{product.name}</strong></td><td data-label="Category">{product.category}</td><td data-label="SKU">{product.sku}</td><td data-label="Units sold">{product.units}</td><td data-label="Revenue">{currency(product.revenue)}</td><td data-label="Change">{product.change}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className="panel admin-record-panel" aria-labelledby="customer-record-title">
        <div className="admin-section-heading">
          <div><h3 id="customer-record-title">Add customer</h3><p>Create a customer record with their contact details.</p></div>
        </div>
        <form className="admin-record-form">
          <label className="admin-order-field"><span>Full name <b>*</b></span><input className="field" placeholder="Customer name" required /></label>
          <label className="admin-order-field"><span>Email <b>*</b></span><input className="field" type="email" placeholder="name@example.com" required /></label>
          <label className="admin-order-field"><span>Phone</span><input className="field" type="tel" placeholder="Phone number" /></label>
          <label className="admin-order-field"><span>Company</span><input className="field" placeholder="Company name" /></label>
          <div className="admin-order-form__actions"><button className="button" type="reset">Clear form</button><button className="button is-primary" type="button">Add customer</button></div>
        </form>
        <div className="table-scroll admin-data-table-wrap admin-record-table-spacer">
          <table className="data-table admin-data-table admin-customer-table">
            <thead><tr><th>Customer</th><th>Email</th><th>Orders</th><th>Lifetime value</th></tr></thead>
            <tbody>{customers.map((customer) => (
              <tr key={customer.email}><td data-label="Customer"><strong>{customer.customer}</strong></td><td data-label="Email">{customer.email}</td><td data-label="Orders">{data.orders.filter((order) => order.email === customer.email).length}</td><td className="numeric" data-label="Lifetime value">{currency(data.orders.filter((order) => order.email === customer.email).reduce((sum, order) => sum + order.amount, 0))}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className="admin-notes" aria-labelledby="admin-notes-title">
        <div className="admin-section-heading admin-section-heading--page"><div><h3 id="admin-notes-title">Notes</h3><p>Attach a reminder to a customer, product, transaction or order.</p></div></div>
        <div className="admin-notes__grid">
          <article className="panel admin-notes__composer">
            <div className="admin-data-card__heading"><div><h4>Add a note</h4><p>Record context alongside a specific entry.</p></div></div>
            <form className="admin-notes__form" onSubmit={saveNote}>
              <label className="admin-order-field"><span>Record type</span><select className="field" name="recordType"><option>Order</option><option>Customer</option><option>Product</option><option>Income</option><option>Expense</option></select></label>
              <label className="admin-order-field"><span>Related record</span><input className="field" name="relatedRecord" placeholder="Order ID, customer or SKU" required /></label>
              <label className="admin-order-field"><span>Note</span><textarea className="field admin-notes__textarea" name="body" rows={4} placeholder="Add context or a follow-up…" required /></label>
              <div className="admin-notes__form-footer"><span>Private to this workspace</span><button className="button is-primary" type="submit">Save note</button></div>
            </form>
          </article>
          <article className="panel admin-notes__list">
            <div className="admin-data-card__heading"><div><h4>Recent notes</h4><p>Notes attached to saved records.</p></div><span className="admin-order-count">{data.notes.length} notes</span></div>
            {data.notes.map((note) => <div className="admin-note" key={note.id}><div className="admin-note__meta"><span className="badge is-neutral">{note.recordType} · {note.relatedRecord}</span><span>{new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(note.createdAt)}</span></div><p>{note.body}</p><span className="admin-note__author">Added by @{note.createdBy}</span><button className="button admin-data-row-action" type="button" onClick={() => updateData((current) => ({ ...current, notes: current.notes.filter((item) => item.id !== note.id) }))}>Remove</button></div>)}
          </article>
        </div>
      </section>

      <section className="panel admin-order-create" aria-labelledby="admin-order-create-title">
        <div className="admin-section-heading">
          <div><h3 id="admin-order-create-title">Add order</h3><p>Enter one order record, customer and payment details.</p></div>
          <span className="admin-required-note">* Required</span>
        </div>
        <form className="admin-order-form" onSubmit={saveOrder}>
          <label className="admin-order-field"><span>Customer name <b>*</b></span><input className="field" name="customer" placeholder="Full name" required /></label>
          <label className="admin-order-field"><span>Email <b>*</b></span><input className="field" name="email" type="email" placeholder="name@example.com" required /></label>
          <label className="admin-order-field"><span>Order ID</span><input className="field" name="orderId" placeholder="Generated automatically" /></label>
          <label className="admin-order-field"><span>Order date <b>*</b></span><input className="field" name="date" type="date" required /></label>
          <label className="admin-order-field"><span>Amount <b>*</b></span><input className="field" name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" required /></label>
          <label className="admin-order-field"><span>Status <b>*</b></span><select className="field" name="status"><option>Pending</option><option>Processing</option><option>Completed</option></select></label>
          <label className="admin-order-field"><span>Payment method</span><select className="field" name="paymentMethod" defaultValue="Card"><option>Card</option><option>Cash</option><option>Bank transfer</option><option>Other</option></select></label>
          <label className="admin-order-field"><span>Sales channel</span><select className="field" name="channel" defaultValue="Online store"><option>Online store</option><option>Marketplace</option><option>Retail / in person</option></select></label>
          <label className="admin-order-field admin-order-field--wide"><span>Order details</span><textarea className="field admin-order-notes" name="details" rows={2} placeholder="Items, delivery details or notes" /></label>
          <div className="admin-order-form__actions"><button className="button" type="reset">Clear form</button><button className="button is-primary" type="submit">Add order</button></div>
        </form>
      </section>

      <section className="panel admin-order-list" aria-labelledby="admin-order-list-title">
        <div className="admin-section-heading admin-order-list__heading"><div><h3 id="admin-order-list-title">Order records</h3><p>Each row is one customer order.</p></div><span className="admin-order-count">{data.orders.length} orders</span></div>
        <AdminOrderTable />
      </section>

      {selectedIncome && (
        <div className="admin-record-modal-layer">
          <button className="admin-record-modal-backdrop" type="button" aria-label="Close income details" onClick={() => setSelectedIncome(null)} />
          <section className="panel admin-record-modal" role="dialog" aria-modal="true" aria-labelledby="income-details-title">
            <header className="admin-record-modal__heading"><div><span className="badge is-success">Income</span><h2 id="income-details-title">Income details</h2></div><button className="icon-button" type="button" aria-label="Close" onClick={() => setSelectedIncome(null)}>×</button></header>
            <dl className="admin-record-modal__details">
              <div><dt>Category</dt><dd>{selectedIncome.category}</dd></div>
              <div><dt>Amount</dt><dd>{currency(selectedIncome.amount)}</dd></div>
              <div><dt>Date</dt><dd>{new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${selectedIncome.date}T00:00:00Z`))}</dd></div>
              <div><dt>Payment method</dt><dd>{selectedIncome.paymentMethod || "—"}</dd></div>
              <div><dt>Customer or payer</dt><dd>{selectedIncome.payee || "—"}</dd></div>
              <div className="admin-record-modal__details-wide"><dt>Description</dt><dd>{selectedIncome.details || "No description provided."}</dd></div>
            </dl>
            <footer className="admin-record-modal__actions"><button className="button" type="button" onClick={() => setSelectedIncome(null)}>Close</button><button className="button" type="button" onClick={() => removeIncome(selectedIncome.id)}>Delete income</button><button className="button is-primary" type="button" onClick={() => editIncome(selectedIncome)}>Edit income</button></footer>
          </section>
        </div>
      )}

      {selectedExpenseCategory && (
        <div className="admin-record-modal-layer">
          <button className="admin-record-modal-backdrop" type="button" aria-label="Close expense category details" onClick={() => setSelectedExpenseCategory(null)} />
          <section className="panel admin-record-modal" role="dialog" aria-modal="true" aria-labelledby="expense-details-title">
            <header className="admin-record-modal__heading"><div><span className="badge is-warning">Expense overview</span><h2 id="expense-details-title">{selectedExpenseCategory.name}</h2></div><button className="icon-button" type="button" aria-label="Close" onClick={() => setSelectedExpenseCategory(null)}>×</button></header>
            <dl className="admin-record-modal__details"><div><dt>Category</dt><dd>{selectedExpenseCategory.name}</dd></div><div><dt>Current category total</dt><dd>{currency(selectedExpenseCategory.amount)}</dd></div></dl>
            <p className="admin-record-modal__note">
              {expenseRecords.filter((record) => record.category === selectedExpenseCategory.name).length} individual expense record(s) in this category.
            </p>
            <footer className="admin-record-modal__actions"><button className="button is-primary" type="button" onClick={() => setSelectedExpenseCategory(null)}>Close</button></footer>
          </section>
        </div>
      )}

      {selectedExpense && (
        <div className="admin-record-modal-layer">
          <button className="admin-record-modal-backdrop" type="button" aria-label="Close expense details" onClick={() => setSelectedExpense(null)} />
          <section className="panel admin-record-modal" role="dialog" aria-modal="true" aria-labelledby="expense-record-details-title">
            <header className="admin-record-modal__heading"><div><span className="badge is-warning">Expense</span><h2 id="expense-record-details-title">Expense details</h2></div><button className="icon-button" type="button" aria-label="Close" onClick={() => setSelectedExpense(null)}>×</button></header>
            <dl className="admin-record-modal__details">
              <div><dt>Category</dt><dd>{selectedExpense.category}</dd></div>
              <div><dt>Amount</dt><dd>{currency(selectedExpense.amount)}</dd></div>
              <div><dt>Date</dt><dd>{new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${selectedExpense.date}T00:00:00Z`))}</dd></div>
              <div><dt>Payment method</dt><dd>{selectedExpense.paymentMethod || "—"}</dd></div>
              <div><dt>Vendor or recipient</dt><dd>{selectedExpense.payee || "—"}</dd></div>
              <div className="admin-record-modal__details-wide"><dt>Description</dt><dd>{selectedExpense.details || "No description provided."}</dd></div>
            </dl>
            <footer className="admin-record-modal__actions"><button className="button" type="button" onClick={() => setSelectedExpense(null)}>Close</button><button className="button" type="button" onClick={() => removeExpense(selectedExpense.id)}>Delete expense</button><button className="button is-primary" type="button" onClick={() => editExpense(selectedExpense)}>Edit expense</button></footer>
          </section>
        </div>
      )}
    </div>
  );
}
