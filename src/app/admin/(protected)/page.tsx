import { logoutAdmin } from "../actions";
import { getAdminSessionUser } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import AdminOrderTable from "./orders-table";
import "../admin.css";

export default async function AdminPage() {
  const account = await getAdminSessionUser();
  if (!account) redirect("/admin/login");

  return (
    <div className="container admin-workspace">
      <header className="admin-workspace__heading">
        <div className="admin-workspace__title">
          <div>
            <h2>Orders</h2>
            <p>Manage orders for @{account.username}</p>
          </div>
        </div>
        <form action={logoutAdmin}>
          <button className="button" type="submit">
            Sign out
          </button>
        </form>
      </header>

      <section className="admin-workspace__summary" aria-label="Order summary">
        <article className="metric-card admin-workspace__metric">
          <span className="metric-label">Total orders</span>
          <strong className="metric-value">12</strong>
          <span className="admin-workspace__metric-note">
            Across all statuses
          </span>
        </article>
        <article className="metric-card admin-workspace__metric">
          <span className="metric-label">Revenue</span>
          <strong className="metric-value">$3,287.74</strong>
          <span className="admin-workspace__metric-note">Current period</span>
        </article>
        <article className="metric-card admin-workspace__metric">
          <span className="metric-label">Needs attention</span>
          <strong className="metric-value">6</strong>
          <span className="admin-workspace__metric-note">
            Pending or processing
          </span>
        </article>
      </section>

      <section
        className="panel admin-order-create"
        aria-labelledby="admin-order-create-title"
      >
        <div className="admin-section-heading">
          <div>
            <h3 id="admin-order-create-title">Add order</h3>
            <p>Enter customer and payment details</p>
          </div>
          <span className="admin-required-note">* Required</span>
        </div>
        <form className="admin-order-form">
          <label className="admin-order-field">
            <span>
              Customer name <b>*</b>
            </span>
            <input
              className="field"
              name="customer"
              placeholder="Full name"
              required
            />
          </label>
          <label className="admin-order-field">
            <span>
              Email <b>*</b>
            </span>
            <input
              className="field"
              name="email"
              type="email"
              placeholder="name@example.com"
              required
            />
          </label>
          <label className="admin-order-field">
            <span>Order ID</span>
            <input
              className="field"
              name="orderId"
              placeholder="Generated automatically"
            />
          </label>
          <label className="admin-order-field">
            <span>
              Order date <b>*</b>
            </span>
            <input
              className="field"
              name="date"
              type="date"
              defaultValue="2025-05-30"
              required
            />
          </label>
          <label className="admin-order-field">
            <span>
              Amount <b>*</b>
            </span>
            <span className="admin-amount-field">
              <span aria-hidden="true">$</span>
              <input
                className="field"
                name="amount"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                required
              />
            </span>
          </label>
          <label className="admin-order-field">
            <span>
              Status <b>*</b>
            </span>
            <select
              className="field"
              name="status"
              defaultValue="Pending"
              required
            >
              <option>Pending</option>
              <option>Processing</option>
              <option>Completed</option>
            </select>
          </label>
          <label className="admin-order-field">
            <span>Payment method</span>
            <select className="field" name="paymentMethod" defaultValue="Card">
              <option>Card</option>
              <option>Cash</option>
              <option>Bank transfer</option>
              <option>Other</option>
            </select>
          </label>
          <label className="admin-order-field admin-order-field--wide">
            <span>Notes</span>
            <textarea
              className="field admin-order-notes"
              name="notes"
              placeholder="Optional order notes"
              rows={2}
            />
          </label>
          <div className="admin-order-form__actions">
            <button className="button" type="button">
              Clear form
            </button>
            <button className="button is-primary" type="button">
              Add order
            </button>
          </div>
        </form>
      </section>

      <section
        className="panel admin-order-list"
        aria-labelledby="admin-order-list-title"
      >
        <div className="admin-section-heading admin-order-list__heading">
          <div>
            <h3 id="admin-order-list-title">All orders</h3>
            <p>Review and update your order records</p>
          </div>
          <span className="admin-order-count">12 demo orders</span>
        </div>
        <AdminOrderTable />
      </section>
    </div>
  );
}
