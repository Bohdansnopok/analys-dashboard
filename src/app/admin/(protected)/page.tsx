/* eslint-disable @next/next/no-img-element */
"use client";

import {
  useDashboardData,
  type ExpenseCategoryRecord,
  type ExpenseRecord,
  type IncomeRecord,
  type CustomerRecord,
  type ProductRecord,
  type OrderLineItem,
  type OrderRecord,
} from "@/components/dashboard-data/dashboard-data";
import { useEffect, useState, type FormEvent } from "react";
import {
  applyOrderSalesChange,
  applyOrderStockChange,
  changeExpenseTotals,
  changeIncomeTotals,
  deleteOrderWithRelations,
  syncOrderIncome,
} from "@/lib/dashboard-transactions";
import { formatCalendarDate, formatCurrency, formatDate } from "@/lib/format";
import { useDashboardSettings } from "@/components/dashboard-settings/dashboard-settings";
import { resizeAvatar } from "@/lib/avatar";
import AdminOrderTable from "./orders-table";
import "../admin.css";

function getLocalDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function AdminPage() {
  const { data, updateData, persistence } = useDashboardData();
  const { settings } = useDashboardSettings();
  const currency = (value: number) => formatCurrency(value, { currency: settings.currency });
  const income = data.financial.income;
  const expenses = data.financial.expenses;
  const net = data.financial.netIncome;
  const customers = (() => {
    const summary = new Map<string, CustomerRecord & { orderCount: number; totalSpent: number }>();
    for (const customer of data.customers) {
      summary.set(customer.email.toLowerCase(), { ...customer, orderCount: 0, totalSpent: 0 });
    }
    for (const order of data.orders) {
      const key = order.email.toLowerCase();
      const customer = summary.get(key) ?? {
        id: `order-customer-${key}`, email: order.email, name: order.customer, phone: "", company: "", orderCount: 0, totalSpent: 0,
      };
      customer.orderCount += 1;
      customer.totalSpent += order.amount;
      summary.set(key, customer);
    }
    return [...summary.values()].sort((a, b) => a.name.localeCompare(b.name));
  })();
  const [editingIncomeId, setEditingIncomeId] = useState<string | null>(null);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [selectedIncome, setSelectedIncome] = useState<IncomeRecord | null>(null);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseRecord | null>(null);
  const [selectedExpenseCategory, setSelectedExpenseCategory] = useState<ExpenseCategoryRecord | null>(null);
  const [categoryEditor, setCategoryEditor] = useState<"income" | "expense" | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categoryError, setCategoryError] = useState("");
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
  const [productName, setProductName] = useState("");
  const [productSku, setProductSku] = useState("");
  const [productCategory, setProductCategory] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productStock, setProductStock] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const [editingProductSku, setEditingProductSku] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerCompany, setCustomerCompany] = useState("");
  const [customerAvatar, setCustomerAvatar] = useState("");
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [orderError, setOrderError] = useState("");
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [orderItems, setOrderItems] = useState<OrderLineItem[]>([]);
  const [newOrderSku, setNewOrderSku] = useState("");
  const [newOrderQuantity, setNewOrderQuantity] = useState("1");
  const incomeRecords = [...data.incomeRecords].sort((first, second) => second.date.localeCompare(first.date));
  const expenseRecords = [...data.expenseRecords].sort((first, second) => second.date.localeCompare(first.date));

  useEffect(() => {
    if (!selectedIncome && !selectedExpense && !selectedExpenseCategory && !categoryEditor) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedIncome(null);
        setSelectedExpense(null);
        setSelectedExpenseCategory(null);
        setCategoryEditor(null);
      }
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [selectedIncome, selectedExpense, selectedExpenseCategory, categoryEditor]);

  function openCategoryEditor(kind: "income" | "expense") {
    setCategoryEditor(kind);
    setNewCategoryName("");
    setCategoryError("");
  }

  function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!categoryEditor) return;

    const name = newCategoryName.trim();
    const categories = categoryEditor === "income" ? data.revenueSources : data.expenses;
    if (!name) {
      setCategoryError("Enter a category name.");
      return;
    }
    if (categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
      setCategoryError("A category with this name already exists.");
      return;
    }

    if (categoryEditor === "income") {
      updateData((current) => ({
        ...current,
        revenueSources: [
          ...current.revenueSources,
          { id: `source-${crypto.randomUUID()}`, name, amount: 0 },
        ],
      }));
      setIncomeCategory(name);
    } else {
      updateData((current) => ({
        ...current,
        expenses: [
          ...current.expenses,
          { id: `expense-${crypto.randomUUID()}`, name, amount: 0 },
        ],
      }));
      setExpenseCategory(name);
    }

    setCategoryEditor(null);
    setNewCategoryName("");
    setCategoryError("");
  }

  function addOrderItem() {
    const product = data.products.find((item) => item.sku === newOrderSku);
    const quantity = Number(newOrderQuantity);
    if (!product || !Number.isInteger(quantity) || quantity < 1) return;
    const existing = orderItems.find((item) => item.sku === product.sku);
    const nextQuantity = quantity + (existing?.quantity ?? 0);
    const previousQuantity = data.orders.find((item) => item.id === editingOrderId)?.items
      ?.filter((item) => item.sku === product.sku)
      .reduce((total, item) => total + item.quantity, 0) ?? 0;
    if (product.stock !== undefined && nextQuantity > product.stock + previousQuantity) {
      setOrderError(`Only ${product.stock + previousQuantity} ${product.name} unit(s) are available.`);
      return;
    }
    setOrderError("");
    const line: OrderLineItem = { sku: product.sku, productName: product.name, quantity: nextQuantity, unitPrice: product.price ?? 0 };
    setOrderItems((current) => existing
      ? current.map((item) => item.sku === product.sku ? line : item)
      : [...current, line]);
  }

  function saveOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const customer = String(form.get("customer")).trim();
    const maxOrderNumber = Math.max(0, ...data.orders.map((order) => Number(order.id.replace(/\D/g, "")) || 0));
    const id = String(form.get("orderId")).trim().toUpperCase() || `ORD-${String(maxOrderNumber + 1).padStart(4, "0")}`;
    if (data.orders.some((order) => order.id.toLowerCase() === id.toLowerCase() && order.id !== editingOrderId)) {
      setOrderError("An order with this ID already exists.");
      return;
    }
    for (const item of orderItems) {
      const product = data.products.find((candidate) => candidate.sku === item.sku);
      const previousQuantity = data.orders.find((candidate) => candidate.id === editingOrderId)?.items
        ?.filter((candidate) => candidate.sku === item.sku)
        .reduce((total, candidate) => total + candidate.quantity, 0) ?? 0;
      if (!product || (product.stock !== undefined && item.quantity > product.stock + previousQuantity)) {
        setOrderError(`${item.productName} does not have enough stock for this order.`);
        return;
      }
    }
    setOrderError("");
    const initials = customer.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
    const manualAmount = Number(form.get("amount"));
    const itemTotal = orderItems.reduce((total, item) => total + item.quantity * item.unitPrice, 0);
    const order: OrderRecord = {
      id,
      initials,
      customer,
      email: String(form.get("email")).trim().toLowerCase(),
      date: String(form.get("date")),
      amount: orderItems.length ? itemTotal : manualAmount,
      status: String(form.get("status")) as "Pending" | "Processing" | "Completed",
      avatarClass: "lavender",
      items: orderItems,
      paymentMethod: String(form.get("paymentMethod")),
      channel: String(form.get("channel")),
      details: String(form.get("details") ?? "").trim(),
    };
    if (!Number.isFinite(order.amount) || order.amount <= 0) {
      setOrderError("Enter a positive amount or add a product to the order.");
      return;
    }
    updateData((current) => {
      const previousOrder = editingOrderId
        ? current.orders.find((item) => item.id === editingOrderId)
        : undefined;
      const syncedIncome = syncOrderIncome(current, previousOrder, order);
      let products = previousOrder
        ? applyOrderStockChange(syncedIncome.data.products, previousOrder, 1)
        : syncedIncome.data.products;
      if (previousOrder) {
        products = applyOrderSalesChange(products, previousOrder, -1);
      }
      products = applyOrderStockChange(products, order, -1);
      products = applyOrderSalesChange(products, order, 1);
      const existingCustomer = current.customers.find((item) => item.email.toLowerCase() === order.email.toLowerCase());
      const customerRecord: CustomerRecord = existingCustomer
        ? { ...existingCustomer, name: customer }
        : { id: crypto.randomUUID(), name: customer, email: order.email, phone: "", company: "" };
      return {
        ...syncedIncome.data,
        products,
        customers: existingCustomer
          ? current.customers.map((item) => item.id === existingCustomer.id ? customerRecord : item)
          : [...current.customers, customerRecord],
        orders: [syncedIncome.order, ...current.orders.filter((item) => item.id !== editingOrderId && item.id !== id)],
      };
    });
    event.currentTarget.reset();
    setEditingOrderId(null);
    setOrderItems([]);
    setNewOrderSku("");
    setNewOrderQuantity("1");
  }

  function editOrder(order: OrderRecord) {
    setEditingOrderId(order.id);
    setOrderItems(order.items ?? []);
    setOrderError("");
    const form = document.getElementById("admin-order-form") as HTMLFormElement | null;
    if (!form) return;
    for (const [name, value] of Object.entries({ customer: order.customer, email: order.email, orderId: order.id, date: order.date, amount: String(order.amount), status: order.status, paymentMethod: order.paymentMethod ?? "Card", channel: order.channel ?? "Online store", details: order.details ?? "" })) {
      const field = form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null;
      if (field) field.value = value;
    }
    document.getElementById("admin-order-create-title")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function deleteOrder(orderId: string) {
    const order = data.orders.find((item) => item.id === orderId);
    if (!order || !window.confirm(`Delete order ${orderId}?`)) return;
    updateData((current) => deleteOrderWithRelations(current, order));
    if (editingOrderId === orderId) {
      setEditingOrderId(null);
      setOrderItems([]);
      (document.getElementById("admin-order-form") as HTMLFormElement | null)?.reset();
    }
  }

  function resetProductForm() {
    setProductName(""); setProductSku(""); setProductCategory("");
    setProductPrice(""); setProductStock(""); setProductDescription("");
    setEditingProductSku(null); setCatalogError("");
  }

  function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = productName.trim();
    const sku = productSku.trim().toUpperCase();
    const category = productCategory.trim();
    const price = Number(productPrice);
    const stock = Number(productStock);
    if (!name || !sku || !category || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      setCatalogError("Enter a valid name, SKU, category, price and whole stock quantity.");
      return;
    }
    const collision = data.products.find((item) => item.sku.toLowerCase() === sku.toLowerCase() && item.sku !== editingProductSku);
    if (collision) {
      setCatalogError("A product with this SKU already exists.");
      return;
    }
    const previous = data.products.find((item) => item.sku === editingProductSku);
    if (previous && previous.sku !== sku && data.orders.some((order) => order.items?.some((item) => item.sku === previous.sku))) {
      setCatalogError("This SKU is linked to order history and cannot be changed.");
      return;
    }
    const product: ProductRecord = {
      name, sku, category, price, stock, description: productDescription.trim(),
      units: previous?.units ?? 0, revenue: previous?.revenue ?? 0, change: previous?.change ?? "—",
    };
    updateData((current) => ({
      ...current,
      products: previous
        ? current.products.map((item) => item.sku === editingProductSku ? product : item)
        : [...current.products, product],
    }));
    resetProductForm();
  }

  function editProduct(product: ProductRecord) {
    setEditingProductSku(product.sku);
    setProductName(product.name); setProductSku(product.sku); setProductCategory(product.category);
    setProductPrice(String(product.price ?? 0)); setProductStock(String(product.stock ?? 0));
    setProductDescription(product.description ?? ""); setCatalogError("");
    document.getElementById("product-record-title")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function removeProduct(sku: string) {
    if (data.orders.some((order) => order.items?.some((item) => item.sku === sku))) {
      setCatalogError("This product is linked to order history and cannot be deleted.");
      return;
    }
    if (!window.confirm(`Delete product ${sku}?`)) return;
    updateData((current) => ({ ...current, products: current.products.filter((item) => item.sku !== sku) }));
    if (editingProductSku === sku) resetProductForm();
  }

  function resetCustomerForm() {
    setCustomerName(""); setCustomerEmail(""); setCustomerPhone(""); setCustomerCompany("");
    setCustomerAvatar(""); setEditingCustomerId(null); setCatalogError("");
  }

  function saveCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = customerName.trim();
    const email = customerEmail.trim().toLowerCase();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setCatalogError("Enter a customer name and a valid email address.");
      return;
    }
    const collision = customers.find((item) => item.email.toLowerCase() === email && item.id !== editingCustomerId);
    if (collision) {
      setCatalogError("A customer with this email already exists.");
      return;
    }
    const customer: CustomerRecord = {
      id: editingCustomerId ?? crypto.randomUUID(), name, email,
      phone: customerPhone.trim(), company: customerCompany.trim(), avatarDataUrl: customerAvatar,
    };
    const previousCustomer = customers.find((item) => item.id === customer.id);
    updateData((current) => ({
      ...current,
      customers: current.customers.some((item) => item.id === customer.id)
        ? current.customers.map((item) => item.id === customer.id ? customer : item)
        : [...current.customers, customer],
      orders: previousCustomer && previousCustomer.email.toLowerCase() !== customer.email.toLowerCase()
        ? current.orders.map((order) => order.email.toLowerCase() === previousCustomer.email.toLowerCase()
            ? { ...order, customer: customer.name, email: customer.email, initials: customer.name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") }
            : order)
        : current.orders.map((order) => order.email.toLowerCase() === customer.email.toLowerCase()
            ? { ...order, customer: customer.name }
            : order),
    }));
    resetCustomerForm();
  }

  function editCustomer(customer: CustomerRecord) {
    setEditingCustomerId(customer.id);
    setCustomerName(customer.name); setCustomerEmail(customer.email);
    setCustomerPhone(customer.phone); setCustomerCompany(customer.company); setCustomerAvatar(customer.avatarDataUrl ?? ""); setCatalogError("");
    document.getElementById("customer-record-title")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function removeCustomer(customer: CustomerRecord) {
    if (data.orders.some((order) => order.email.toLowerCase() === customer.email.toLowerCase())) return;
    if (!window.confirm(`Delete customer ${customer.name}?`)) return;
    updateData((current) => ({ ...current, customers: current.customers.filter((item) => item.id !== customer.id) }));
    if (editingCustomerId === customer.id) resetCustomerForm();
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
    const nextRecord: IncomeRecord = {
      id: editingIncomeId ?? crypto.randomUUID(),
      date: incomeDate,
      category: incomeCategory.trim(),
      amount,
      paymentMethod: incomePaymentMethod,
      payee: incomePayee.trim(),
      details: incomeDetails.trim(),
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
        <span className={`badge ${persistence === "error" ? "is-warning" : "is-neutral"}`} role="status">
          {persistence === "saving" ? "Saving…" : persistence === "error" ? "Could not save changes" : "Saved to workspace"}
        </span>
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
            <span className="admin-category-control">
              <select className="field" value={incomeCategory} onChange={(event) => setIncomeCategory(event.target.value)}>
                {data.revenueSources.map((source) => <option key={source.id} value={source.name}>{source.name}</option>)}
                {!data.revenueSources.some((source) => source.name === "Other income") && <option value="Other income">Other income</option>}
              </select>
              <button className="admin-category-add" type="button" aria-label="Add income category" title="Add income category" onClick={() => openCategoryEditor("income")}>+</button>
            </span>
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
            <span className="admin-category-control">
              <select className="field" value={expenseCategory} onChange={(event) => setExpenseCategory(event.target.value)}>
                {data.expenses.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
                {!data.expenses.some((item) => item.name === "Other expense") && <option value="Other expense">Other expense</option>}
              </select>
              <button className="admin-category-add" type="button" aria-label="Add expense category" title="Add expense category" onClick={() => openCategoryEditor("expense")}>+</button>
            </span>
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
                    <td data-label="Date">{formatCalendarDate(record.date)}</td>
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
                    <td data-label="Date">{formatCalendarDate(record.date)}</td>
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
        <form className="admin-record-form" onSubmit={saveProduct}>
          <label className="admin-order-field"><span>Product name <b>*</b></span><input className="field" value={productName} onChange={(event) => setProductName(event.target.value)} maxLength={120} required /></label>
          <label className="admin-order-field"><span>SKU <b>*</b></span><input className="field" value={productSku} onChange={(event) => setProductSku(event.target.value)} maxLength={64} required /></label>
          <label className="admin-order-field"><span>Category <b>*</b></span><input className="field" value={productCategory} onChange={(event) => setProductCategory(event.target.value)} maxLength={80} required /></label>
          <label className="admin-order-field"><span>Unit price <b>*</b></span><input className="field" type="number" min="0" step="0.01" value={productPrice} onChange={(event) => setProductPrice(event.target.value)} required /></label>
          <label className="admin-order-field"><span>Stock quantity <b>*</b></span><input className="field" type="number" min="0" step="1" value={productStock} onChange={(event) => setProductStock(event.target.value)} required /></label>
          <label className="admin-order-field admin-order-field--wide"><span>Description</span><textarea className="field admin-order-notes" rows={2} maxLength={2000} value={productDescription} onChange={(event) => setProductDescription(event.target.value)} /></label>
          {catalogError && <p className="admin-form-error" role="alert">{catalogError}</p>}
          <div className="admin-order-form__actions">{editingProductSku && <button className="button" type="button" onClick={resetProductForm}>Cancel edit</button>}<button className="button" type="reset" onClick={resetProductForm}>Clear form</button><button className="button is-primary" type="submit">{editingProductSku ? "Save product" : "Add product"}</button></div>
        </form>
        <div className="table-scroll admin-data-table-wrap admin-record-table-spacer">
          <table className="data-table admin-data-table admin-product-table">
            <thead><tr><th>Product</th><th>Category</th><th>SKU</th><th>Price</th><th>Stock</th><th>Units sold</th><th>Revenue</th><th>Change</th><th>Actions</th></tr></thead>
            <tbody>{data.products.map((product) => (
              <tr key={product.sku}>
                <td data-label="Product"><strong>{product.name}</strong></td><td data-label="Category">{product.category}</td><td data-label="SKU">{product.sku}</td><td data-label="Price">{currency(product.price ?? 0)}</td><td data-label="Stock">{product.stock ?? "—"}</td><td data-label="Units sold">{product.units}</td><td data-label="Revenue">{currency(product.revenue)}</td><td data-label="Change">{product.change}</td><td data-label="Actions"><div className="admin-record-actions"><button className="button admin-data-row-action" type="button" onClick={() => editProduct(product)}>Edit</button><button className="button admin-data-row-action" type="button" onClick={() => removeProduct(product.sku)}>Delete</button></div></td>
              </tr>
            ))}{data.products.length === 0 && <tr><td colSpan={9}>No products yet.</td></tr>}</tbody>
          </table>
        </div>
      </section>

      <section className="panel admin-record-panel" aria-labelledby="customer-record-title">
        <div className="admin-section-heading">
          <div><h3 id="customer-record-title">Add customer</h3><p>Create a customer record with their contact details.</p></div>
        </div>
        <form className="admin-record-form" onSubmit={saveCustomer}>
          <label className="admin-order-field"><span>Full name <b>*</b></span><input className="field" value={customerName} onChange={(event) => setCustomerName(event.target.value)} maxLength={120} required /></label>
          <label className="admin-order-field"><span>Email <b>*</b></span><input className="field" type="email" value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} maxLength={254} required /></label>
          <label className="admin-order-field"><span>Phone</span><input className="field" type="tel" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} maxLength={40} /></label>
          <label className="admin-order-field"><span>Company</span><input className="field" value={customerCompany} onChange={(event) => setCustomerCompany(event.target.value)} maxLength={120} /></label>
          <div className="admin-order-field admin-customer-avatar-field">
            <span>Avatar</span>
            <label className="admin-customer-avatar-picker">
              {customerAvatar ? (
                <img src={customerAvatar} alt="Customer avatar preview" />
              ) : (
                <span>{customerName.trim().slice(0, 2).toUpperCase() || "C"}</span>
              )}
              <span>{customerAvatar ? "Change photo" : "Choose photo"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  try {
                    setCustomerAvatar(await resizeAvatar(file));
                    setCatalogError("");
                  } catch (error) {
                    setCatalogError(error instanceof Error ? error.message : "Could not process this image.");
                  } finally {
                    event.target.value = "";
                  }
                }}
              />
            </label>
          </div>
          {catalogError && <p className="admin-form-error" role="alert">{catalogError}</p>}
          <div className="admin-order-form__actions">{editingCustomerId && <button className="button" type="button" onClick={resetCustomerForm}>Cancel edit</button>}<button className="button" type="reset" onClick={resetCustomerForm}>Clear form</button><button className="button is-primary" type="submit">{editingCustomerId ? "Save customer" : "Add customer"}</button></div>
        </form>
        <div className="table-scroll admin-data-table-wrap admin-record-table-spacer">
          <table className="data-table admin-data-table admin-customer-table">
            <thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Company</th><th>Orders</th><th>Lifetime value</th><th>Actions</th></tr></thead>
            <tbody>{customers.map((customer) => (
              <tr key={customer.email}><td data-label="Customer"><span className="admin-customer-identity">{customer.avatarDataUrl ? <img src={customer.avatarDataUrl} alt="" /> : <span className="avatar" aria-hidden="true">{customer.name.slice(0, 2).toUpperCase()}</span>}<strong>{customer.name}</strong></span></td><td data-label="Email">{customer.email}</td><td data-label="Phone">{customer.phone || "—"}</td><td data-label="Company">{customer.company || "—"}</td><td data-label="Orders">{customer.orderCount}</td><td className="numeric" data-label="Lifetime value">{currency(customer.totalSpent)}</td><td data-label="Actions"><div className="admin-record-actions"><button className="button admin-data-row-action" type="button" onClick={() => editCustomer(customer)}>Edit</button><button className="button admin-data-row-action" type="button" disabled={customer.orderCount > 0} title={customer.orderCount > 0 ? "Customers with orders are kept in order history" : undefined} onClick={() => removeCustomer(customer)}>Delete</button></div></td></tr>
            ))}{customers.length === 0 && <tr><td colSpan={7}>No customers yet.</td></tr>}</tbody>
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
            {data.notes.map((note) => <div className="admin-note" key={note.id}><div className="admin-note__meta"><span className="badge is-neutral">{note.recordType} · {note.relatedRecord}</span><span>{formatDate(note.createdAt, { dateStyle: "medium", timeZone: settings.timeZone })}</span></div><p>{note.body}</p><span className="admin-note__author">Added by @{note.createdBy}</span><button className="button admin-data-row-action" type="button" onClick={() => updateData((current) => ({ ...current, notes: current.notes.filter((item) => item.id !== note.id) }))}>Remove</button></div>)}
          </article>
        </div>
      </section>

      <section className="panel admin-order-create" aria-labelledby="admin-order-create-title">
        <div className="admin-section-heading">
          <div><h3 id="admin-order-create-title">{editingOrderId ? `Edit order ${editingOrderId}` : "Add order"}</h3><p>Add catalog products to track sales and update stock. Completed orders are also recorded as income.</p></div>
          <span className="admin-required-note">* Required</span>
        </div>
        <form className="admin-order-form" id="admin-order-form" onSubmit={saveOrder}>
          <label className="admin-order-field"><span>Customer name <b>*</b></span><input className="field" name="customer" placeholder="Full name" required /></label>
          <label className="admin-order-field"><span>Email <b>*</b></span><input className="field" name="email" type="email" placeholder="name@example.com" required /></label>
          <label className="admin-order-field"><span>Order ID</span><input className="field" name="orderId" maxLength={64} placeholder="Generated automatically" /></label>
          <label className="admin-order-field"><span>Order date <b>*</b></span><input className="field" name="date" type="date" defaultValue={getLocalDateKey()} required /></label>
          <label className="admin-order-field"><span>Amount {orderItems.length === 0 && <b>*</b>}</span><input className="field" name="amount" type="number" min="0.01" step="0.01" placeholder={orderItems.length ? "Calculated from products" : "0.00"} disabled={orderItems.length > 0} required={orderItems.length === 0} /></label>
          <label className="admin-order-field"><span>Status <b>*</b></span><select className="field" name="status"><option>Pending</option><option>Processing</option><option>Completed</option></select></label>
          <label className="admin-order-field"><span>Payment method</span><select className="field" name="paymentMethod" defaultValue="Card"><option>Card</option><option>Cash</option><option>Bank transfer</option><option>Other</option></select></label>
          <label className="admin-order-field"><span>Sales channel</span><select className="field" name="channel" defaultValue="Online store"><option>Online store</option><option>Marketplace</option><option>Retail / in person</option></select></label>
          <div className="admin-order-field admin-order-field--wide admin-order-items">
            <span>Products in this order</span>
            {orderItems.length > 0 && <ul className="admin-order-items__list">{orderItems.map((item) => <li key={item.sku}><span>{item.productName} · {item.quantity} × {currency(item.unitPrice)}</span><button className="button admin-data-row-action" type="button" onClick={() => setOrderItems((current) => current.filter((entry) => entry.sku !== item.sku))}>Remove</button></li>)}</ul>}
            <div className="admin-order-items__controls">
              <select className="field" aria-label="Product to add" value={newOrderSku} onChange={(event) => setNewOrderSku(event.target.value)}>
                <option value="">Choose a product</option>
                {data.products.map((product) => <option value={product.sku} key={product.sku}>{product.name} · {product.sku} · {product.stock ?? "untracked"} in stock</option>)}
              </select>
              <input className="field" type="number" min="1" step="1" aria-label="Product quantity" value={newOrderQuantity} onChange={(event) => setNewOrderQuantity(event.target.value)} />
              <button className="button" type="button" onClick={addOrderItem} disabled={!newOrderSku}>Add item</button>
            </div>
            {orderItems.length > 0 && <p className="admin-order-items__total">Order total: <strong>{currency(orderItems.reduce((total, item) => total + item.quantity * item.unitPrice, 0))}</strong> · Amount is calculated from products</p>}
          </div>
          <label className="admin-order-field admin-order-field--wide"><span>Order details</span><textarea className="field admin-order-notes" name="details" rows={2} placeholder="Items, delivery details or notes" /></label>
          {orderError && <p className="admin-form-error" role="alert">{orderError}</p>}
          <div className="admin-order-form__actions">{editingOrderId && <button className="button" type="button" onClick={() => { setEditingOrderId(null); setOrderItems([]); setOrderError(""); (document.getElementById("admin-order-form") as HTMLFormElement | null)?.reset(); }}>Cancel edit</button>}<button className="button" type="reset" onClick={() => { setOrderError(""); setEditingOrderId(null); setOrderItems([]); }}>Clear form</button><button className="button is-primary" type="submit">{editingOrderId ? "Save order" : "Add order"}</button></div>
        </form>
      </section>

      <section className="panel admin-order-list" aria-labelledby="admin-order-list-title">
        <div className="admin-section-heading admin-order-list__heading"><div><h3 id="admin-order-list-title">Order records</h3><p>Each row is one customer order.</p></div><span className="admin-order-count">{data.orders.length} orders</span></div>
        <AdminOrderTable onEditOrder={editOrder} onDeleteOrder={deleteOrder} />
      </section>

      {selectedIncome && (
        <div className="admin-record-modal-layer">
          <button className="admin-record-modal-backdrop" type="button" aria-label="Close income details" onClick={() => setSelectedIncome(null)} />
          <section className="panel admin-record-modal" role="dialog" aria-modal="true" aria-labelledby="income-details-title">
            <header className="admin-record-modal__heading"><div><span className="badge is-success">Income</span><h2 id="income-details-title">Income details</h2></div><button className="icon-button" type="button" aria-label="Close" onClick={() => setSelectedIncome(null)}>×</button></header>
            <dl className="admin-record-modal__details">
              <div><dt>Category</dt><dd>{selectedIncome.category}</dd></div>
              <div><dt>Amount</dt><dd>{currency(selectedIncome.amount)}</dd></div>
              <div><dt>Date</dt><dd>{formatDate(new Date(`${selectedIncome.date}T00:00:00Z`), { dateStyle: "long", timeZone: "UTC" })}</dd></div>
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
              <div><dt>Date</dt><dd>{formatDate(new Date(`${selectedExpense.date}T00:00:00Z`), { dateStyle: "long", timeZone: "UTC" })}</dd></div>
              <div><dt>Payment method</dt><dd>{selectedExpense.paymentMethod || "—"}</dd></div>
              <div><dt>Vendor or recipient</dt><dd>{selectedExpense.payee || "—"}</dd></div>
              <div className="admin-record-modal__details-wide"><dt>Description</dt><dd>{selectedExpense.details || "No description provided."}</dd></div>
            </dl>
            <footer className="admin-record-modal__actions"><button className="button" type="button" onClick={() => setSelectedExpense(null)}>Close</button><button className="button" type="button" onClick={() => removeExpense(selectedExpense.id)}>Delete expense</button><button className="button is-primary" type="button" onClick={() => editExpense(selectedExpense)}>Edit expense</button></footer>
          </section>
        </div>
      )}

      {categoryEditor && (
        <div className="admin-record-modal-layer">
          <button
            className="admin-record-modal-backdrop"
            type="button"
            aria-label="Close category dialog"
            onClick={() => setCategoryEditor(null)}
          />
          <section
            className="panel admin-record-modal admin-category-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-category-title"
          >
            <header className="admin-record-modal__heading">
              <div>
                <span className="badge is-neutral">New category</span>
                <h2 id="admin-category-title">
                  Add {categoryEditor === "income" ? "income" : "expense"} category
                </h2>
              </div>
              <button
                className="icon-button"
                type="button"
                aria-label="Close"
                onClick={() => setCategoryEditor(null)}
              >
                ×
              </button>
            </header>
            <form className="admin-category-form" onSubmit={saveCategory}>
              <label className="admin-order-field" htmlFor="admin-new-category">
                <span>Category name <b>*</b></span>
                <input
                  autoFocus
                  className="field"
                  id="admin-new-category"
                  maxLength={40}
                  placeholder="For example, subscriptions"
                  required
                  value={newCategoryName}
                  onChange={(event) => {
                    setNewCategoryName(event.target.value);
                    setCategoryError("");
                  }}
                />
              </label>
              {categoryError && <p className="admin-category-error" role="alert">{categoryError}</p>}
              <footer className="admin-record-modal__actions">
                <button className="button" type="button" onClick={() => setCategoryEditor(null)}>
                  Cancel
                </button>
                <button className="button is-primary" type="submit">Add category</button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
