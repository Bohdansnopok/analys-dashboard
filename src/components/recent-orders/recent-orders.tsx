"use client";

import { createPortal } from "react-dom";
import Link from "next/link";
import { useDashboardData } from "@/components/dashboard-data/dashboard-data";
import { formatCalendarDate, formatCurrency } from "@/lib/format";
import { useDashboardSettings } from "@/components/dashboard-settings/dashboard-settings";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import "./recent-orders.css";

type OrderStatus = "Completed" | "Processing" | "Pending";

type Order = {
  id: string;
  initials: string;
  customer: string;
  date: string;
  amount: string;
  status: OrderStatus;
  avatarClass: string;
  items?: Array<{ productName: string; quantity: number }>;
};

type OrderMenuPosition = {
  orderId: string;
  top: number;
  left: number;
};

const statusClass: Record<OrderStatus, string> = {
  Completed: "success",
  Processing: "warning",
  Pending: "neutral",
};

export default function RecentOrders() {
  const { data } = useDashboardData();
  const { settings } = useDashboardSettings();
  const orders: Order[] = [...data.orders]
    .sort((first, second) => second.date.localeCompare(first.date))
    .slice(0, 4)
    .map((order) => ({
    id: order.id, initials: order.initials, customer: order.customer,
    date: formatCalendarDate(order.date),
    amount: formatCurrency(order.amount, { currency: settings.currency }), status: order.status, avatarClass: order.avatarClass, items: order.items,
  }));
  const [openOrderMenu, setOpenOrderMenu] = useState<OrderMenuPosition | null>(
    null,
  );
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [copyMessage, setCopyMessage] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handlePointerDown(event: globalThis.MouseEvent) {
      const target = event.target as Node;
      if (
        !menuRef.current?.contains(target) &&
        !triggerRef.current?.contains(target)
      ) {
        setOpenOrderMenu(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenOrderMenu(null);
        setSelectedOrder(null);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!copyMessage) return;

    const timeoutId = window.setTimeout(() => setCopyMessage(""), 2200);
    return () => window.clearTimeout(timeoutId);
  }, [copyMessage]);

  function toggleOrderMenu(event: MouseEvent<HTMLButtonElement>, order: Order) {
    if (openOrderMenu?.orderId === order.id) {
      setOpenOrderMenu(null);
      return;
    }

    const triggerBounds = event.currentTarget.getBoundingClientRect();
    const menuHeight = 88;
    const menuTop =
      triggerBounds.bottom + menuHeight + 8 > window.innerHeight
        ? triggerBounds.top - menuHeight - 6
        : triggerBounds.bottom + 6;

    triggerRef.current = event.currentTarget;
    setOpenOrderMenu({
      orderId: order.id,
      top: menuTop,
      left: Math.max(
        8,
        Math.min(triggerBounds.right - 176, window.innerWidth - 184),
      ),
    });
  }

  async function copyOrderId(orderId: string) {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopyMessage(`${orderId} copied`);
    } catch {
      setCopyMessage("Could not copy order ID");
    }

    setOpenOrderMenu(null);
  }

  const activeMenuOrder = orders.find(
    (order) => order.id === openOrderMenu?.orderId,
  );

  return (
    <section className="recent-orders">
      <div className="container">
        <div className="recent-orders__top-line flex">
          <div className="flex-col">
            <h2 className="recent-orders__title">Recent Orders</h2>
            <p className="recent-orders__subtitle">
              Keep track of your latest transactions
            </p>
          </div>
          <Link className="button" href="/orders">
            View all orders
          </Link>
        </div>
        <div className="table-scroll recent-orders__table-wrap">
          <table className="data-table recent-orders__table">
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Customer</th>
                <th scope="col">Date</th>
                <th scope="col">Amount</th>
                <th scope="col">Status</th>
                <th scope="col" className="recent-orders__action-heading">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td data-label="Order">
                    <span className="recent-orders__id">#{order.id}</span>
                  </td>
                  <td data-label="Customer">
                    <span className="recent-orders__customer">
                      <span
                        className={`avatar recent-orders__avatar is-${order.avatarClass}`}
                        aria-hidden="true"
                      >
                        {order.initials}
                      </span>
                      <strong>{order.customer}</strong>
                    </span>
                  </td>
                  <td data-label="Date">{order.date}</td>
                  <td className="numeric" data-label="Amount">{order.amount}</td>
                  <td data-label="Status">
                    <span className={`badge is-${statusClass[order.status]}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="recent-orders__action-cell" data-label="Actions">
                    <button
                      className="icon-button recent-orders__action"
                      type="button"
                      aria-label={`More actions for ${order.id}`}
                      aria-haspopup="menu"
                      aria-expanded={openOrderMenu?.orderId === order.id}
                      onClick={(event) => toggleOrderMenu(event, order)}
                    >
                      <span />
                      <span />
                      <span />
                    </button>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td className="admin-order-empty" colSpan={6}>No orders yet. Add an order from the admin workspace.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {openOrderMenu &&
        activeMenuOrder &&
        createPortal(
          <div
            className="recent-orders__action-menu"
            id={`order-actions-${activeMenuOrder.id}`}
            role="menu"
            aria-label={`Actions for ${activeMenuOrder.id}`}
            ref={menuRef}
            style={{ top: openOrderMenu.top, left: openOrderMenu.left }}
          >
            <button
              className="recent-orders__action-menu-item"
              type="button"
              role="menuitem"
              onClick={() => {
                setSelectedOrder(activeMenuOrder);
                setOpenOrderMenu(null);
              }}
            >
              View order details
            </button>
            <button
              className="recent-orders__action-menu-item"
              type="button"
              role="menuitem"
              onClick={() => void copyOrderId(activeMenuOrder.id)}
            >
              Copy order ID
            </button>
          </div>,
          document.body,
        )}
      {selectedOrder && (
        <div className="recent-orders__details-layer">
          <button
            className="recent-orders__details-backdrop"
            type="button"
            aria-label="Close order details"
            onClick={() => setSelectedOrder(null)}
          />
          <section
            className="recent-orders__details-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="recent-order-details-title"
          >
            <h2 id="recent-order-details-title">Order #{selectedOrder.id}</h2>
            <dl className="recent-orders__details-list">
              <div>
                <dt>Customer</dt>
                <dd>{selectedOrder.customer}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{selectedOrder.date}</dd>
              </div>
              <div>
                <dt>Amount</dt>
                <dd>{selectedOrder.amount}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{selectedOrder.status}</dd>
              </div>
              {selectedOrder.items?.length ? <div><dt>Items</dt><dd>{selectedOrder.items.map((item) => `${item.quantity} × ${item.productName}`).join(", ")}</dd></div> : null}
            </dl>
            <button
              className="button"
              type="button"
              onClick={() => setSelectedOrder(null)}
            >
              Close
            </button>
          </section>
        </div>
      )}
      {copyMessage && (
        <div className="recent-orders__copy-message" role="status">
          {copyMessage}
        </div>
      )}
    </section>
  );
}
