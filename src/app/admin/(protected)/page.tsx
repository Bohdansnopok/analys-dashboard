import { logoutAdmin } from "../actions";
import { getAdminSessionUser } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import AdminOrderTable from "./orders-table";
import "../admin.css";

const periodMetrics = [
  { period: "Last 7 days", revenue: "$5,840", orders: "286", customers: "42", average: "$20.42", change: "+6.7%" },
  { period: "Last 30 days", revenue: "$24,580", orders: "1,248", customers: "186", average: "$19.69", change: "+12.8%" },
  { period: "Last 90 days", revenue: "$71,240", orders: "3,864", customers: "612", average: "$18.44", change: "+10.2%" },
  { period: "This year", revenue: "$186,420", orders: "10,284", customers: "1,486", average: "$18.12", change: "+14.6%" },
];

const products = [
  { name: "Everyday backpack", category: "Accessories", sku: "BP-104", units: "284", revenue: "$8,520", change: "+18.4%" },
  { name: "Ceramic travel mug", category: "Home & living", sku: "MG-208", units: "216", revenue: "$6,264", change: "+9.6%" },
  { name: "Insulated bottle", category: "Accessories", sku: "BT-310", units: "192", revenue: "$5,760", change: "−2.3%" },
  { name: "Canvas weekend tote", category: "Bags", sku: "BG-022", units: "168", revenue: "$5,040", change: "+6.1%" },
];

const revenueSources = [
  { name: "Online store", amount: "$31,840", share: "65.9%" },
  { name: "Marketplace", amount: "$11,490", share: "23.8%" },
  { name: "Retail / in person", amount: "$4,964", share: "10.3%" },
];

const expenseCategories = [
  { name: "Inventory & supplies", amount: "$12,240", share: "56.3%" },
  { name: "Marketing", amount: "$4,560", share: "21.0%" },
  { name: "Fees & shipping", amount: "$2,940", share: "13.5%" },
  { name: "Refunds & adjustments", amount: "$1,990", share: "9.2%" },
];

export default async function AdminPage() {
  const account = await getAdminSessionUser();
  if (!account) redirect("/admin/login");

  return (
    <div className="container admin-workspace">
      <header className="admin-workspace__heading">
        <div className="admin-workspace__title">
          <span className="admin-workspace__eyebrow">MetricFlow · Workspace management</span>
          <div>
            <h2>Store data</h2>
            <p>Manage the numbers and records displayed across your dashboard.</p>
          </div>
        </div>
        <div className="admin-workspace__account">
          <span className="admin-workspace__account-name">Signed in as @{account.username}</span>
          <form action={logoutAdmin}>
            <button className="button" type="submit">Sign out</button>
          </form>
        </div>
      </header>

      <section className="admin-workspace__summary" aria-label="Managed data overview">
        <article className="metric-card admin-workspace__metric">
          <span className="metric-label">Orders</span>
          <strong className="metric-value">12</strong>
          <span className="admin-workspace__metric-note">Demo order records</span>
        </article>
        <article className="metric-card admin-workspace__metric">
          <span className="metric-label">Revenue · last 30 days</span>
          <strong className="metric-value">$24,580</strong>
          <span className="admin-workspace__metric-note">Dashboard period total</span>
        </article>
        <article className="metric-card admin-workspace__metric">
          <span className="metric-label">Top products</span>
          <strong className="metric-value">4</strong>
          <span className="admin-workspace__metric-note">Product performance records</span>
        </article>
        <article className="metric-card admin-workspace__metric">
          <span className="metric-label">Expenses · last 30 days</span>
          <strong className="metric-value">$21,730</strong>
          <span className="admin-workspace__metric-note">Across 4 categories</span>
        </article>
      </section>

      <section className="admin-section" aria-labelledby="admin-analytics-data-title">
        <div className="admin-section-heading admin-section-heading--page">
          <div>
            <h3 id="admin-analytics-data-title">Analytics data</h3>
            <p>Update the sample values shown in dashboard cards and charts.</p>
          </div>
          <span className="badge is-neutral">Presentation controls</span>
        </div>

        <div className="admin-data-grid">
          <article className="panel admin-data-card admin-data-card--wide">
            <div className="admin-data-card__heading">
              <div><h4>Period statistics</h4><p>Revenue, orders, customers and average order value</p></div>
              <span className="admin-data-card__icon is-blue">↗</span>
            </div>
            <div className="table-scroll admin-data-table-wrap">
              <table className="data-table admin-data-table admin-period-table">
                <thead><tr><th>Period</th><th>Revenue</th><th>Orders</th><th>Customers</th><th>Avg. order</th><th>Change</th></tr></thead>
                <tbody>{periodMetrics.map((metric) => (
                  <tr key={metric.period}>
                    <td data-label="Period"><strong>{metric.period}</strong></td><td className="numeric" data-label="Revenue">{metric.revenue}</td><td data-label="Orders">{metric.orders}</td><td data-label="Customers">{metric.customers}</td><td data-label="Avg. order">{metric.average}</td><td data-label="Change"><span className="badge is-success">{metric.change}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <div className="admin-data-editor">
              <span className="admin-data-editor__title">Add or update a period</span>
              <div className="admin-data-editor__grid admin-data-editor__grid--period">
                <label className="admin-order-field"><span>Period</span><select className="field" defaultValue="Last 30 days"><option>Last 7 days</option><option>Last 30 days</option><option>Last 90 days</option><option>This year</option></select></label>
                <label className="admin-order-field"><span>Revenue</span><input className="field" placeholder="$0.00" /></label>
                <label className="admin-order-field"><span>Orders</span><input className="field" type="number" min="0" placeholder="0" /></label>
                <label className="admin-order-field"><span>New customers</span><input className="field" type="number" min="0" placeholder="0" /></label>
                <label className="admin-order-field"><span>Avg. order value</span><input className="field" placeholder="$0.00" /></label>
                <label className="admin-order-field"><span>Change</span><input className="field" placeholder="+0.0%" /></label>
              </div>
              <button className="button is-primary" type="button">Save period data</button>
            </div>
          </article>

          <article className="panel admin-data-card admin-data-card--wide">
            <div className="admin-data-card__heading">
              <div><h4>Financial summary</h4><p>Figures used in the income and expenses panel</p></div>
              <span className="admin-data-card__icon is-green">$</span>
            </div>
            <div className="admin-financial-preview">
              <div><span>Total income</span><strong>$48,294</strong></div>
              <div><span>Total expenses</span><strong>$21,730</strong></div>
              <div><span>Net income</span><strong>$26,564</strong></div>
              <div><span>Income target</span><strong>$56,000</strong></div>
            </div>
            <div className="admin-data-editor">
              <span className="admin-data-editor__title">Edit summary figures</span>
              <div className="admin-data-editor__grid admin-data-editor__grid--two">
                <label className="admin-order-field"><span>Total income</span><input className="field" defaultValue="48294" /></label>
                <label className="admin-order-field"><span>Total expenses</span><input className="field" defaultValue="21730" /></label>
                <label className="admin-order-field"><span>Income target</span><input className="field" defaultValue="56000" /></label>
                <label className="admin-order-field"><span>Income change</span><input className="field" defaultValue="+12.8%" /></label>
                <label className="admin-order-field"><span>Expense change</span><input className="field" defaultValue="−3.2%" /></label>
                <label className="admin-order-field"><span>Net income change</span><input className="field" defaultValue="+19.6%" /></label>
              </div>
              <button className="button is-primary" type="button">Save financial summary</button>
            </div>
          </article>

          <article className="panel admin-data-card admin-data-card--wide">
            <div className="admin-data-card__heading">
              <div><h4>Top products</h4><p>Product labels and performance shown in Analytics</p></div>
              <span className="admin-data-card__icon is-violet">P</span>
            </div>
            <div className="table-scroll admin-data-table-wrap">
              <table className="data-table admin-data-table admin-product-table">
                <thead><tr><th>Product</th><th>Category</th><th>SKU</th><th>Units sold</th><th>Revenue</th><th>Change</th><th>Action</th></tr></thead>
                <tbody>{products.map((product) => (
                  <tr key={product.sku}><td data-label="Product"><strong>{product.name}</strong></td><td data-label="Category">{product.category}</td><td data-label="SKU">{product.sku}</td><td data-label="Units sold">{product.units}</td><td className="numeric" data-label="Revenue">{product.revenue}</td><td data-label="Change"><span className={`badge ${product.change.startsWith("−") ? "is-danger" : "is-success"}`}>{product.change}</span></td><td data-label="Actions"><button className="button admin-data-row-action" type="button">Edit</button></td></tr>
                ))}</tbody>
              </table>
            </div>
            <div className="admin-data-editor">
              <span className="admin-data-editor__title">Add product performance</span>
              <div className="admin-data-editor__grid admin-data-editor__grid--product">
                <label className="admin-order-field"><span>Product name</span><input className="field" placeholder="Product name" /></label>
                <label className="admin-order-field"><span>Category</span><input className="field" placeholder="Category" /></label>
                <label className="admin-order-field"><span>SKU</span><input className="field" placeholder="SKU-001" /></label>
                <label className="admin-order-field"><span>Units sold</span><input className="field" type="number" min="0" placeholder="0" /></label>
                <label className="admin-order-field"><span>Revenue</span><input className="field" placeholder="$0.00" /></label>
                <label className="admin-order-field"><span>Change</span><input className="field" placeholder="+0.0%" /></label>
              </div>
              <button className="button is-primary" type="button">Add product</button>
            </div>
          </article>

          <article className="panel admin-data-card">
            <div className="admin-data-card__heading">
              <div><h4>Revenue sources</h4><p>Channel totals and share of income</p></div>
              <span className="admin-data-card__icon is-blue">↗</span>
            </div>
            <div className="admin-data-list">{revenueSources.map((source) => (
              <div className="admin-data-list__row" key={source.name}><span>{source.name}</span><strong>{source.amount}</strong><span className="badge is-neutral">{source.share}</span></div>
            ))}</div>
            <div className="admin-data-editor">
              <span className="admin-data-editor__title">Add revenue source</span>
              <div className="admin-data-editor__grid admin-data-editor__grid--source">
                <label className="admin-order-field"><span>Channel</span><input className="field" placeholder="Channel name" /></label>
                <label className="admin-order-field"><span>Revenue</span><input className="field" placeholder="$0.00" /></label>
              </div>
              <button className="button is-primary" type="button">Add source</button>
            </div>
          </article>

          <article className="panel admin-data-card">
            <div className="admin-data-card__heading">
              <div><h4>Expense categories</h4><p>Costs, fees and refunds for this period</p></div>
              <span className="admin-data-card__icon is-amber">−</span>
            </div>
            <div className="admin-data-list">{expenseCategories.map((category) => (
              <div className="admin-data-list__row" key={category.name}><span>{category.name}</span><strong>{category.amount}</strong><span className="badge is-neutral">{category.share}</span></div>
            ))}</div>
            <div className="admin-data-editor">
              <span className="admin-data-editor__title">Add expense category</span>
              <div className="admin-data-editor__grid admin-data-editor__grid--source">
                <label className="admin-order-field"><span>Category</span><input className="field" placeholder="Category name" /></label>
                <label className="admin-order-field"><span>Amount</span><input className="field" placeholder="$0.00" /></label>
              </div>
              <button className="button is-primary" type="button">Add category</button>
            </div>
          </article>
        </div>
      </section>

      <section className="admin-notes" aria-labelledby="admin-notes-title">
        <div className="admin-section-heading admin-section-heading--page">
          <div>
            <h3 id="admin-notes-title">Internal notes</h3>
            <p>Keep follow-ups and context next to the records they refer to.</p>
          </div>
          <span className="badge is-neutral">Private workspace notes</span>
        </div>
        <div className="admin-notes__grid">
          <article className="panel admin-notes__composer">
            <div className="admin-data-card__heading">
              <div><h4>Write a note</h4><p>Link a reminder to a dashboard record.</p></div>
              <span className="admin-data-card__icon is-violet">✎</span>
            </div>
            <form className="admin-notes__form">
              <label className="admin-order-field">
                <span>Record type</span>
                <select className="field" defaultValue="Order">
                  <option>Order</option>
                  <option>Period statistics</option>
                  <option>Product</option>
                  <option>Revenue source</option>
                  <option>Expense category</option>
                  <option>Financial summary</option>
                </select>
              </label>
              <label className="admin-order-field">
                <span>Related record</span>
                <select className="field" defaultValue="ORD-2047 · Sarah Johnson">
                  <option>ORD-2047 · Sarah Johnson</option>
                  <option>Everyday backpack · BP-104</option>
                  <option>Last 30 days</option>
                  <option>Inventory &amp; supplies</option>
                  <option>Online store</option>
                </select>
              </label>
              <label className="admin-order-field">
                <span>Note</span>
                <textarea className="field admin-notes__textarea" rows={4} placeholder="Add context, a reminder or a follow-up…" />
              </label>
              <div className="admin-notes__form-footer">
                <span>Only visible to workspace admins</span>
                <button className="button is-primary" type="button">Save note</button>
              </div>
            </form>
          </article>

          <article className="panel admin-notes__list">
            <div className="admin-data-card__heading">
              <div><h4>Recent notes</h4><p>Notes attached to current sample records</p></div>
              <span className="admin-order-count">3 notes</span>
            </div>
            <div className="admin-note">
              <div className="admin-note__meta"><span className="badge is-warning">Order · ORD-2047</span><span>May 29, 2025</span></div>
              <p>Payment confirmation is still pending. Check processor status before changing the order.</p>
              <span className="admin-note__author">Added by @{account.username}</span>
            </div>
            <div className="admin-note">
              <div className="admin-note__meta"><span className="badge is-neutral">Product · BP-104</span><span>May 28, 2025</span></div>
              <p>Backpack sales are up this period. Confirm the next supplier restock.</p>
              <span className="admin-note__author">Added by @{account.username}</span>
            </div>
            <div className="admin-note">
              <div className="admin-note__meta"><span className="badge is-neutral">Expense · Inventory</span><span>May 27, 2025</span></div>
              <p>Review the latest inventory invoice before closing this month’s expenses.</p>
              <span className="admin-note__author">Added by @{account.username}</span>
            </div>
          </article>
        </div>
      </section>

      <section className="panel admin-order-create" aria-labelledby="admin-order-create-title">
        <div className="admin-section-heading">
          <div><h3 id="admin-order-create-title">Add order</h3><p>Enter customer, payment and order status details.</p></div>
          <span className="admin-required-note">* Required</span>
        </div>
        <form className="admin-order-form">
          <label className="admin-order-field"><span>Customer name <b>*</b></span><input className="field" name="customer" placeholder="Full name" required /></label>
          <label className="admin-order-field"><span>Email <b>*</b></span><input className="field" name="email" type="email" placeholder="name@example.com" required /></label>
          <label className="admin-order-field"><span>Order ID</span><input className="field" name="orderId" placeholder="Generated automatically" /></label>
          <label className="admin-order-field"><span>Order date <b>*</b></span><input className="field" name="date" type="date" defaultValue="2025-05-30" required /></label>
          <label className="admin-order-field"><span>Amount <b>*</b></span><span className="admin-amount-field"><span aria-hidden="true">$</span><input className="field" name="amount" type="number" min="0" step="0.01" placeholder="0.00" required /></span></label>
          <label className="admin-order-field"><span>Status <b>*</b></span><select className="field" name="status" defaultValue="Pending" required><option>Pending</option><option>Processing</option><option>Completed</option></select></label>
          <label className="admin-order-field"><span>Payment method</span><select className="field" name="paymentMethod" defaultValue="Card"><option>Card</option><option>Cash</option><option>Bank transfer</option><option>Other</option></select></label>
          <label className="admin-order-field admin-order-field--wide"><span>Notes</span><textarea className="field admin-order-notes" name="notes" placeholder="Optional order notes" rows={2} /></label>
          <div className="admin-order-form__actions"><button className="button" type="reset">Clear form</button><button className="button is-primary" type="button">Add order</button></div>
        </form>
      </section>

      <section className="panel admin-order-list" aria-labelledby="admin-order-list-title">
        <div className="admin-section-heading admin-order-list__heading">
          <div><h3 id="admin-order-list-title">Orders</h3><p>Review and manage customer transactions.</p></div>
          <span className="admin-order-count">12 demo orders</span>
        </div>
        <AdminOrderTable />
      </section>
    </div>
  );
}
