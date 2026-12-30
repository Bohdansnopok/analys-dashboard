import RevenueChart from "@/components/revenue-chart/revenue-chart";
import "./analytics.css";
import Stats from "@/components/stats/stats";

const financialMetrics = [
  {
    title: "Total income",
    value: "$48,294",
    percentage: 86,
    centerValue: "$48.3k",
    centerLabel: "income",
    detail: "86% of $56k target",
    change: "+12.8%",
    note: "Gross revenue received",
    color: "var(--color-primary)",
    changeClass: "is-success",
  },
  {
    title: "Total expenses",
    value: "$21,730",
    percentage: 45,
    centerValue: "45%",
    centerLabel: "of income",
    detail: "45% of total income",
    change: "−3.2%",
    note: "Costs, fees & refunds",
    color: "var(--color-warning)",
    changeClass: "is-warning",
  },
  {
    title: "Net income",
    value: "$26,564",
    percentage: 55,
    centerValue: "55%",
    centerLabel: "net margin",
    detail: "Income − expenses",
    change: "+19.6%",
    note: "Amount left after expenses",
    color: "var(--color-success)",
    changeClass: "is-success",
  },
];

const revenueSources = [
  { name: "Online store", amount: "$31,840", share: 65.9, color: "var(--color-primary)" },
  { name: "Marketplace", amount: "$11,490", share: 23.8, color: "var(--color-success)" },
  { name: "Retail / in person", amount: "$4,964", share: 10.3, color: "var(--color-warning)" },
];

const expenseCategories = [
  { name: "Inventory & supplies", amount: "$12,240", value: 100, color: "var(--color-warning)" },
  { name: "Marketing", amount: "$4,560", value: 37.3, color: "var(--color-primary)" },
  { name: "Fees & shipping", amount: "$2,940", value: 24, color: "var(--color-info)" },
  { name: "Refunds & adjustments", amount: "$1,990", value: 16.3, color: "var(--color-danger)" },
];

export default function AnalyticsPage() {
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
              <tr>
                <td data-label="Product"><span className="analytics__product-cell"><strong>Everyday backpack</strong><br />Accessories · SKU BP-104</span></td>
                <td data-label="Units sold">284</td>
                <td className="numeric" data-label="Revenue">$8,520</td>
                <td data-label="Change"><span className="badge is-success">+18.4%</span></td>
              </tr>
              <tr>
                <td data-label="Product"><span className="analytics__product-cell"><strong>Ceramic travel mug</strong><br />Home &amp; living · SKU MG-208</span></td>
                <td data-label="Units sold">216</td>
                <td className="numeric" data-label="Revenue">$6,264</td>
                <td data-label="Change"><span className="badge is-success">+9.6%</span></td>
              </tr>
              <tr>
                <td data-label="Product"><span className="analytics__product-cell"><strong>Insulated bottle</strong><br />Accessories · SKU BT-310</span></td>
                <td data-label="Units sold">192</td>
                <td className="numeric" data-label="Revenue">$5,760</td>
                <td data-label="Change"><span className="badge is-danger">−2.3%</span></td>
              </tr>
              <tr>
                <td data-label="Product"><span className="analytics__product-cell"><strong>Canvas weekend tote</strong><br />Bags · SKU BG-022</span></td>
                <td data-label="Units sold">168</td>
                <td className="numeric" data-label="Revenue">$5,040</td>
                <td data-label="Change"><span className="badge is-success">+6.1%</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <section className="analytics__financial panel" aria-labelledby="financial-summary-title">
        <header className="analytics__financial-header">
          <div>
            <h2 id="financial-summary-title">Income, expenses &amp; net</h2>
            <p>Illustrative financial summary · Last 30 days</p>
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
            <p>How the $48,294 total is distributed</p>
          </header>
          <div className="analytics__breakdown-column-label">Share</div>
          <div className="analytics__source-list">
            {revenueSources.map((source) => (
              <div className="analytics__source" key={source.name}>
                <div className="analytics__source-label">
                  <strong>{source.name}</strong>
                  <strong>{source.amount} · {source.share}%</strong>
                </div>
                <div className="analytics__bar-track" aria-label={`${source.share}% share`} role="img">
                  <span style={{ width: `${source.share}%`, background: source.color }} />
                </div>
              </div>
            ))}
          </div>
          <footer className="analytics__breakdown-footer">
            <span>Illustrative sample data</span>
            <strong>3 channels · $48,294</strong>
          </footer>
        </article>

        <article className="analytics__breakdown panel">
          <header className="analytics__breakdown-header">
            <h2>Expense breakdown</h2>
            <p>Category totals for this period</p>
          </header>
          <div className="analytics__breakdown-column-label">Amount</div>
          <div className="analytics__expense-list">
            {expenseCategories.map((category) => (
              <div className="analytics__expense" key={category.name}>
                <span className="analytics__expense-dot" style={{ background: category.color }} />
                <span className="analytics__expense-name">{category.name}</span>
                <div className="analytics__bar-track" aria-label={`${category.amount} category total`} role="img">
                  <span style={{ width: `${category.value}%`, background: category.color }} />
                </div>
                <strong>{category.amount}</strong>
              </div>
            ))}
          </div>
          <footer className="analytics__breakdown-footer">
            <span>Illustrative sample data</span>
            <strong>Total · $21,730</strong>
          </footer>
        </article>
      </section>
    </div>
  );
}
