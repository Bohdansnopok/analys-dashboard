"use client";

import RevenueChart from "@/components/revenue-chart/revenue-chart";
import "./analytics.css";
import Stats from "@/components/stats/stats";
import { useDashboardData, type ExpenseRecord, type IncomeRecord } from "@/components/dashboard-data/dashboard-data";
import { useEffect, useState } from "react";
import { formatCalendarDate, formatCurrency } from "@/lib/format";
import { useDashboardSettings } from "@/components/dashboard-settings/dashboard-settings";

const sourceColors = ["var(--color-primary)", "var(--color-success)", "var(--color-warning)", "var(--color-info)"];
const expenseColors = ["var(--color-warning)", "var(--color-primary)", "var(--color-info)", "var(--color-danger)"];
type CategorySelection = { kind: "income" | "expense"; name: string };

export default function AnalyticsPage() {
  const { data } = useDashboardData();
  const { settings } = useDashboardSettings();
  const currency = (value: number) => formatCurrency(value, { currency: settings.currency, maximumFractionDigits: 0 });
  const [selectedCategory, setSelectedCategory] = useState<CategorySelection | null>(null);
  const financial = data.financial;
  const net = financial.netIncome;
  const expenseShare = financial.income > 0 ? Math.round(financial.expenses / financial.income * 100) : 0;
  const netMargin = financial.income > 0 ? Math.round((net / financial.income) * 100) : 0;
  const financialMetrics = [
    { title: "Total income", value: currency(financial.income), percentage: financial.income > 0 ? 100 : 0, centerValue: `${(financial.income / 1000).toFixed(1)}k`, centerLabel: "income", detail: "All recorded income", note: "Income entered in admin", color: "var(--color-primary)" },
    { title: "Total expenses", value: currency(financial.expenses), percentage: expenseShare, centerValue: `${expenseShare}%`, centerLabel: "of income", detail: `${expenseShare}% of total income`, note: "Costs, fees & refunds", color: "var(--color-warning)" },
    { title: "Net income", value: currency(net), percentage: Math.min(100, Math.abs(netMargin)), centerValue: `${netMargin}%`, centerLabel: "net margin", detail: "Income − expenses", note: "Amount left after expenses", color: net >= 0 ? "var(--color-success)" : "var(--color-danger)" },
  ];
  const revenueTotal = data.revenueSources.reduce((sum, source) => sum + source.amount, 0);
  const expenseTotal = data.expenses.reduce((sum, category) => sum + category.amount, 0);
  const selectedRecords: Array<IncomeRecord | ExpenseRecord> = selectedCategory
    ? (selectedCategory.kind === "income" ? data.incomeRecords : data.expenseRecords)
        .filter((record) => record.category === selectedCategory.name)
        .sort((first, second) => second.date.localeCompare(first.date))
    : [];

  useEffect(() => {
    if (!selectedCategory) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setSelectedCategory(null);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [selectedCategory]);

  return (
    <div className="analytics container">
      <Stats />
      <section className="analytics__chart" aria-label="Revenue analytics">
        <RevenueChart showOrderStatuses={false} />
      </section>
      <div className="analytics__top-products">
        <div className="analytics__top-products__top-line flex-col">
          <h2>Top Products</h2>
          <div className="subtitle eyebrow">Best performers by revenue</div>
        </div>
        <div className="table-scroll">
          <table className="data-table analytics__top-products__table">
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Units sold</th>
                <th scope="col">Revenue</th>
                <th scope="col">Change</th>
              </tr>
            </thead>
            <tbody>
              {data.products.map((product) => <tr key={product.sku}>
                <td data-label="Product"><span className="analytics__product-cell"><strong>{product.name}</strong><br />{product.category} · SKU {product.sku}</span></td>
                <td data-label="Units sold">{product.units.toLocaleString("en-US")}</td>
                <td className="numeric" data-label="Revenue">{currency(product.revenue)}</td>
                <td data-label="Change"><span className={`badge ${product.change.startsWith("−") || product.change.startsWith("-") ? "is-danger" : "is-success"}`}>{product.change}</span></td>
              </tr>)}
              {data.products.length === 0 && <tr><td colSpan={4}>Add products to see performance here.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <section className="analytics__financial panel" aria-labelledby="financial-summary-title">
        <header className="analytics__financial-header">
          <div>
            <h2 id="financial-summary-title">Income, expenses &amp; net</h2>
            <p>Totals from all admin records</p>
          </div>
        </header>
        <div className="analytics__financial-grid">
          {financialMetrics.map((metric) => (
            <article className="analytics__financial-item" key={metric.title}>
              <div className="analytics__financial-main">
                <div
                  className="analytics__financial-ring"
                  style={{
                    background: `conic-gradient(${metric.color} 0 ${metric.percentage}%, var(--color-border) ${metric.percentage}% 100%)`,
                  }}
                  role="img"
                  aria-label={`${metric.percentage}%`}
                >
                  <div className="analytics__financial-ring-center">
                    <strong>{metric.centerValue}</strong>
                    <span>{metric.centerLabel}</span>
                  </div>
                </div>
                <div className="analytics__financial-copy">
                  <h3>{metric.title}</h3>
                  <strong className="analytics__financial-value">{metric.value}</strong>
                  <p>{metric.detail}</p>
                </div>
              </div>
              <p className="analytics__financial-note">{metric.note}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="analytics__breakdowns" aria-label="Revenue sources and expense breakdown">
        <article className="analytics__breakdown panel">
          <header className="analytics__breakdown-header">
            <h2>Revenue sources</h2>
            <p>How the {currency(revenueTotal)} total is distributed</p>
          </header>
          <div className="analytics__breakdown-column-label">Share</div>
          <div className="analytics__source-list">
            {data.revenueSources.map((source, index) => { const share = revenueTotal ? Math.round(source.amount / revenueTotal * 1000) / 10 : 0; return (
              <button className="analytics__source analytics__category-trigger" key={source.id} type="button" onClick={() => setSelectedCategory({ kind: "income", name: source.name })} aria-label={`View income records for ${source.name}`}>
                <div className="analytics__source-label">
                  <strong>{source.name}</strong>
                  <strong>{currency(source.amount)} · {share}%</strong>
                </div>
                <div className="analytics__bar-track" aria-label={`${share}% share`} role="img">
                  <span style={{ width: `${share}%`, background: sourceColors[index % sourceColors.length] }} />
                </div>
              </button>
            ); })}
          </div>
          <footer className="analytics__breakdown-footer">
            <span>Revenue sources</span>
            <strong>{data.revenueSources.length} channels · {currency(revenueTotal)}</strong>
          </footer>
        </article>

        <article className="analytics__breakdown panel">
          <header className="analytics__breakdown-header">
            <h2>Expense breakdown</h2>
            <p>Totals from all recorded expenses</p>
          </header>
          <div className="analytics__breakdown-column-label">Amount</div>
          <div className="analytics__expense-list">
            {data.expenses.map((category, index) => { const value = expenseTotal ? Math.round(category.amount / Math.max(...data.expenses.map((item) => item.amount), 1) * 1000) / 10 : 0; const color = expenseColors[index % expenseColors.length]; return (
              <button className="analytics__expense analytics__category-trigger" key={category.id} type="button" onClick={() => setSelectedCategory({ kind: "expense", name: category.name })} aria-label={`View expense records for ${category.name}`}>
                <span className="analytics__expense-dot" style={{ background: color }} />
                <span className="analytics__expense-name">{category.name}</span>
                <div className="analytics__bar-track" aria-label={`${currency(category.amount)} category total`} role="img">
                  <span style={{ width: `${value}%`, background: color }} />
                </div>
                <strong>{currency(category.amount)}</strong>
              </button>
            ); })}
          </div>
          <footer className="analytics__breakdown-footer">
            <span>Expense categories</span>
            <strong>Total · {currency(expenseTotal)}</strong>
          </footer>
        </article>
      </section>
      {selectedCategory && (
        <div className="analytics__modal-layer">
          <button
            className="analytics__modal-backdrop"
            type="button"
            aria-label="Close transaction details"
            onClick={() => setSelectedCategory(null)}
          />
          <section
            className="panel analytics__details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="analytics-details-title"
          >
            <header className="analytics__details-heading">
              <div>
                <span className={`badge ${selectedCategory.kind === "income" ? "is-success" : "is-warning"}`}>
                  {selectedCategory.kind === "income" ? "Income" : "Expense"}
                </span>
                <h2 id="analytics-details-title">{selectedCategory.name}</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                aria-label="Close"
                onClick={() => setSelectedCategory(null)}
              >
                ×
              </button>
            </header>
            <div className="analytics__details-list">
              {selectedRecords.map((record) => (
                <article className="analytics__details-record" key={record.id}>
                  <div className="analytics__details-record-top">
                    <strong>{formatCurrency(record.amount, { currency: settings.currency })}</strong>
                    <time dateTime={record.date}>{formatCalendarDate(record.date)}</time>
                  </div>
                  <dl>
                    <div><dt>Category</dt><dd>{record.category}</dd></div>
                    <div><dt>Payment method</dt><dd>{record.paymentMethod || "—"}</dd></div>
                    <div><dt>{selectedCategory.kind === "income" ? "Payer" : "Vendor or recipient"}</dt><dd>{record.payee || "—"}</dd></div>
                    <div className="analytics__details-description"><dt>Description</dt><dd>{record.details || "No description provided."}</dd></div>
                  </dl>
                </article>
              ))}
              {selectedRecords.length === 0 && (
                <p className="analytics__details-empty">No records have been added to this category yet.</p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
