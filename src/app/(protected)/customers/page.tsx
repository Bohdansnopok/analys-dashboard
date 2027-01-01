/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useState } from "react";
import { useDashboardData, type CustomerRecord } from "@/components/dashboard-data/dashboard-data";
import { useDashboardSettings } from "@/components/dashboard-settings/dashboard-settings";
import { formatCalendarDate, formatCurrency } from "@/lib/format";
import "./customers.css";

type CustomerSummary = CustomerRecord & {
  orderCount: number;
  totalSpent: number;
  lastOrderDate: string;
};

export default function CustomersPage() {
  const { data } = useDashboardData();
  const { settings } = useDashboardSettings();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("Newest customer");
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSummary | null>(null);

  const customers = useMemo(() => {
    const summary = new Map<string, CustomerSummary>();

    for (const customer of data.customers) {
      const key = customer.email.trim().toLowerCase();
      summary.set(key, {
        ...customer,
        orderCount: 0,
        totalSpent: 0,
        lastOrderDate: "",
      });
    }

    for (const order of data.orders) {
      const key = order.email.trim().toLowerCase() || `order:${order.id}`;
      const customer = summary.get(key) ?? {
        id: `order-customer-${key}`,
        name: order.customer,
        email: order.email,
        phone: "",
        company: "",
        orderCount: 0,
        totalSpent: 0,
        lastOrderDate: "",
      };
      customer.orderCount += 1;
      customer.totalSpent += order.amount;
      if (!customer.lastOrderDate || order.date > customer.lastOrderDate) {
        customer.lastOrderDate = order.date;
      }
      summary.set(key, customer);
    }

    const normalizedSearch = search.trim().toLowerCase();
    return [...summary.values()]
      .filter((customer) =>
        !normalizedSearch ||
        [customer.name, customer.email, customer.phone, customer.company].some((value) =>
          value.toLowerCase().includes(normalizedSearch),
        ),
      )
      .sort((first, second) => {
        if (sort === "Highest spend") return second.totalSpent - first.totalSpent;
        if (sort === "Most orders") return second.orderCount - first.orderCount;
        if (sort === "Name A-Z") return first.name.localeCompare(second.name);
        return second.lastOrderDate.localeCompare(first.lastOrderDate);
      });
  }, [data.customers, data.orders, search, sort]);

  const totalCustomers = customers.length;
  const totalSpent = customers.reduce((sum, customer) => sum + customer.totalSpent, 0);
  const averageSpent = customers.length ? totalSpent / customers.length : 0;
  const repeatCustomers = customers.filter((customer) => customer.orderCount > 1).length;

  useEffect(() => {
    if (!selectedCustomer) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedCustomer(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [selectedCustomer]);

  function customerOrders(email: string) {
    return data.orders
      .filter((order) => order.email.trim().toLowerCase() === email.trim().toLowerCase())
      .sort((first, second) => second.date.localeCompare(first.date));
  }

  return (
    <div className="customers container">
      <section className="customers__summary" aria-label="Customer overview">
        <article className="metric-card">
          <span className="metric-label">Total customers</span>
          <strong className="metric-value">{totalCustomers.toLocaleString("en-US")}</strong>
        </article>
        <article className="metric-card">
          <span className="metric-label">Repeat customers</span>
          <strong className="metric-value">{repeatCustomers.toLocaleString("en-US")}</strong>
        </article>
        <article className="metric-card">
          <span className="metric-label">Customer lifetime value</span>
          <strong className="metric-value">{formatCurrency(totalSpent, { currency: settings.currency })}</strong>
        </article>
        <article className="metric-card">
          <span className="metric-label">Average spend</span>
          <strong className="metric-value">{formatCurrency(averageSpent, { currency: settings.currency })}</strong>
        </article>
      </section>

      <section className="panel customers__panel" aria-labelledby="customers-list-title">
        <div className="customers__toolbar">
          <div>
            <h2 id="customers-list-title">Customer list</h2>
            <p>{customers.length} customer{customers.length === 1 ? "" : "s"}</p>
          </div>
          <div className="customers__controls">
            <label>
              <span className="customers__control-label">Search</span>
              <input
                className="field"
                type="search"
                value={search}
                placeholder="Name, email or company"
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <label>
              <span className="customers__control-label">Sort</span>
              <select className="field" value={sort} onChange={(event) => setSort(event.target.value)}>
                <option>Newest customer</option>
                <option>Highest spend</option>
                <option>Most orders</option>
                <option>Name A-Z</option>
              </select>
            </label>
          </div>
        </div>

        <div className="table-scroll">
          <table className="data-table customers__table">
            <thead>
              <tr>
                <th scope="col">Customer</th>
                <th scope="col">Company</th>
                <th scope="col">Phone</th>
                <th scope="col">Orders</th>
                <th scope="col">Lifetime value</th>
                <th scope="col">Last order</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => {
                const initials = customer.name
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase();
                return (
                  <tr key={customer.id}>
                    <td data-label="Customer">
                      <span className="customers__identity">
                        {customer.avatarDataUrl ? (
                          <img className="customers__avatar" src={customer.avatarDataUrl} alt={`${customer.name} avatar`} />
                        ) : (
                          <span className="avatar" aria-hidden="true">{initials || "C"}</span>
                        )}
                        <span>
                          <strong>{customer.name}</strong>
                          <small>{customer.email || "No email"}</small>
                        </span>
                      </span>
                    </td>
                    <td data-label="Company">{customer.company || "—"}</td>
                    <td data-label="Phone">{customer.phone || "—"}</td>
                    <td data-label="Orders">{customer.orderCount}</td>
                    <td className="numeric" data-label="Lifetime value">
                      {formatCurrency(customer.totalSpent, { currency: settings.currency })}
                    </td>
                    <td data-label="Last order">
                      {customer.lastOrderDate ? formatCalendarDate(customer.lastOrderDate) : "—"}
                    </td>
                    <td data-label="Action">
                      <button className="button" type="button" onClick={() => setSelectedCustomer(customer)}>
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={7} className="customers__empty">
                    {search ? "No customers match your search." : "No customers yet. Add an order or customer in the Admin workspace."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedCustomer && (
        <div className="customers__modal-layer">
          <button
            className="customers__modal-backdrop"
            type="button"
            aria-label="Close customer details"
            onClick={() => setSelectedCustomer(null)}
          />
          <section className="panel customers__modal" role="dialog" aria-modal="true" aria-labelledby="customer-details-title">
            <header className="customers__modal-heading">
              <div>
                <span className="badge is-neutral">Customer</span>
                <h2 id="customer-details-title">{selectedCustomer.name}</h2>
              </div>
              <button className="icon-button" type="button" aria-label="Close" onClick={() => setSelectedCustomer(null)}>×</button>
            </header>
            <dl className="customers__details">
              <div><dt>Email</dt><dd>{selectedCustomer.email || "—"}</dd></div>
              <div><dt>Phone</dt><dd>{selectedCustomer.phone || "—"}</dd></div>
              <div><dt>Company</dt><dd>{selectedCustomer.company || "—"}</dd></div>
              <div><dt>Lifetime value</dt><dd>{formatCurrency(selectedCustomer.totalSpent, { currency: settings.currency })}</dd></div>
            </dl>
            <div className="customers__order-history">
              <h3>Order history</h3>
              {customerOrders(selectedCustomer.email).map((order) => (
                <article key={order.id}>
                  <div>
                    <strong>#{order.id}</strong>
                    <span>{formatCalendarDate(order.date)}</span>
                  </div>
                  <div>
                    <strong>{formatCurrency(order.amount, { currency: settings.currency })}</strong>
                    <span className={`badge ${
                      order.status === "Completed" ? "is-success" :
                      order.status === "Processing" ? "is-warning" : "is-neutral"
                    }`}>{order.status}</span>
                  </div>
                </article>
              ))}
              {customerOrders(selectedCustomer.email).length === 0 && (
                <p className="customers__order-empty">No orders for this customer.</p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
