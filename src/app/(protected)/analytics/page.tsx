"use client";

import RevenueChart from "@/components/revenue-chart/revenue-chart";
import "./analytics.css";
import Stats from "@/components/stats/stats";
import { useDashboardData } from "@/components/dashboard-data/dashboard-data";

const sourceColors = ["var(--color-primary)", "var(--color-success)", "var(--color-warning)", "var(--color-info)"];
const expenseColors = ["var(--color-warning)", "var(--color-primary)", "var(--color-info)", "var(--color-danger)"];
const currency = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

export default function AnalyticsPage() {
  const { data } = useDashboardData();
  const financial = data.financial;
  const net = financial.income - financial.expenses;
  const expenseShare = financial.income > 0 ? Math.round(financial.expenses / financial.income * 100) : 0;
  const financialMetrics = [
    { title: "Total income", value: currency(financial.income), percentage: financial.target > 0 ? Math.min(100, Math.round(financial.income / financial.target * 100)) : 0, centerValue: `${(financial.income / 1000).toFixed(1)}k`, centerLabel: "income", detail: `${financial.target ? Math.round(financial.income / financial.target * 100) : 0}% of ${currency(financial.target)} target`, change: financial.incomeChange, note: "Gross revenue received", color: "var(--color-primary)", changeClass: "is-success" },
    { title: "Total expenses", value: currency(financial.expenses), percentage: expenseShare, centerValue: `${expenseShare}%`, centerLabel: "of income", detail: `${expenseShare}% of total income`, change: financial.expenseChange, note: "Costs, fees & refunds", color: "var(--color-warning)", changeClass: "is-warning" },
    { title: "Net income", value: currency(net), percentage: financial.income ? Math.max(0, Math.round(net / financial.income * 100)) : 0, centerValue: `${financial.income ? Math.max(0, Math.round(net / financial.income * 100)) : 0}%`, centerLabel: "net margin", detail: "Income − expenses", change: financial.netChange, note: "Amount left after expenses", color: "var(--color-success)", changeClass: "is-success" },
  ];
  const revenueTotal = data.revenueSources.reduce((sum, source) => sum + source.amount, 0);
  const expenseTotal = data.expenses.reduce((sum, category) => sum + category.amount, 0);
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
            </tbody>
          </table>
        </div>
      </div>
      <section className="analytics__financial panel" aria-labelledby="financial-summary-title">
        <header className="analytics__financial-header">
          <div>
            <h2 id="financial-summary-title">Income, expenses &amp; net</h2>
            <p>Financial summary · Last 30 days</p>
          </div>
          <span className="analytics__sample-label"><span />Sample figures</span>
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
                  <span className={`badge ${metric.changeClass}`}>{metric.change}</span>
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
              <div className="analytics__source" key={source.id}>
                <div className="analytics__source-label">
                  <strong>{source.name}</strong>
                  <strong>{currency(source.amount)} · {share}%</strong>
                </div>
                <div className="analytics__bar-track" aria-label={`${share}% share`} role="img">
                  <span style={{ width: `${share}%`, background: sourceColors[index % sourceColors.length] }} />
                </div>
              </div>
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
            <p>Category totals for this period</p>
          </header>
          <div className="analytics__breakdown-column-label">Amount</div>
          <div className="analytics__expense-list">
            {data.expenses.map((category, index) => { const value = expenseTotal ? Math.round(category.amount / Math.max(...data.expenses.map((item) => item.amount), 1) * 1000) / 10 : 0; const color = expenseColors[index % expenseColors.length]; return (
              <div className="analytics__expense" key={category.id}>
                <span className="analytics__expense-dot" style={{ background: color }} />
                <span className="analytics__expense-name">{category.name}</span>
                <div className="analytics__bar-track" aria-label={`${currency(category.amount)} category total`} role="img">
                  <span style={{ width: `${value}%`, background: color }} />
                </div>
                <strong>{currency(category.amount)}</strong>
              </div>
            ); })}
          </div>
          <footer className="analytics__breakdown-footer">
            <span>Expense categories</span>
            <strong>Total · {currency(expenseTotal)}</strong>
          </footer>
        </article>
      </section>
    </div>
  );
}
