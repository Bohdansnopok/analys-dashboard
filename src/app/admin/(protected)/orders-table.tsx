"use client";

import { createPortal } from "react-dom";
import { useDashboardData, type OrderRecord, type OrderStatus } from "@/components/dashboard-data/dashboard-data";
import { formatCalendarDate, formatCurrency } from "@/lib/format";
import { useDashboardSettings } from "@/components/dashboard-settings/dashboard-settings";
import { applyOrderInventoryChange } from "@/lib/dashboard-transactions";
import { useEffect, useRef, useState, type MouseEvent } from "react";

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

export default function AdminOrderTable({
  onEditOrder,
  onDeleteOrder,
}: {
  onEditOrder?: (order: OrderRecord) => void;
  onDeleteOrder?: (orderId: string) => void;
}) {
  const { data, updateData } = useDashboardData();
  const { settings } = useDashboardSettings();
  const orders = data.orders;
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [sortOrder, setSortOrder] = useState("Newest first");
  const [pageSize, setPageSize] = useState(4);
  const [currentPage, setCurrentPage] = useState(1);
  const [openOrderMenu, setOpenOrderMenu] = useState<OrderMenuPosition | null>(
    null,
  );
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const normalizedSearch = search.trim().toLowerCase();
  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      !normalizedSearch ||
      [order.id, order.customer, order.email].some((value) =>
        value.toLowerCase().includes(normalizedSearch),
      );
    const matchesStatus =
      statusFilter === "All statuses" || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });
  const sortedOrders = [...filteredOrders].sort((first, second) => {
    if (sortOrder === "Oldest first") {
      return first.date.localeCompare(second.date);
    }
    if (sortOrder === "Amount: high to low") {
      return second.amount - first.amount;
    }
    if (sortOrder === "Amount: low to high") {
      return first.amount - second.amount;
    }
    return second.date.localeCompare(first.date);
  });
  const totalPages = Math.max(1, Math.ceil(sortedOrders.length / pageSize));
  const page = Math.min(currentPage, totalPages);
  const visibleOrders = sortedOrders.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );
  const firstVisibleOrder =
    sortedOrders.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastVisibleOrder = Math.min(page * pageSize, sortedOrders.length);
  const pageNumbers = Array.from(
    { length: totalPages },
    (_, index) => index + 1,
  );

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

  function updateSearch(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function updateStatusFilter(value: string) {
    setStatusFilter(value);
    setCurrentPage(1);
  }

  function updateSortOrder(value: string) {
    setSortOrder(value);
    setCurrentPage(1);
  }

  function updatePageSize(value: string) {
    setPageSize(Number(value));
    setCurrentPage(1);
  }

  function toggleOrderMenu(
    event: MouseEvent<HTMLButtonElement>,
    orderId: string,
  ) {
    if (openOrderMenu?.orderId === orderId) {
      setOpenOrderMenu(null);
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    const menuHeight = 126;
    const top =
      bounds.bottom + menuHeight + 8 > window.innerHeight
        ? bounds.top - menuHeight - 6
        : bounds.bottom + 6;

    triggerRef.current = event.currentTarget;
    setOpenOrderMenu({
      orderId,
      top,
      left: Math.max(8, Math.min(bounds.right - 168, window.innerWidth - 176)),
    });
  }

  return (
    <>
      <div className="admin-order-toolbar">
        <label className="admin-order-search">
          <span className="admin-order-filter-label">Search orders</span>
          <input
            className="field"
            type="search"
            placeholder="Search by order, customer or email"
            value={search}
            onChange={(event) => updateSearch(event.target.value)}
          />
        </label>
        <label className="admin-order-status-filter admin-order-select">
          <span className="admin-order-filter-label">Filter by status</span>
          <select
            className="field"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => updateStatusFilter(event.target.value)}
          >
            <option>All statuses</option>
            <option>Pending</option>
            <option>Processing</option>
            <option>Completed</option>
          </select>
        </label>
        <label className="admin-order-sort admin-order-select">
          <span className="admin-order-filter-label">Sort orders</span>
          <select
            className="field"
            aria-label="Sort orders"
            value={sortOrder}
            onChange={(event) => updateSortOrder(event.target.value)}
          >
            <option>Newest first</option>
            <option>Oldest first</option>
            <option>Amount: high to low</option>
            <option>Amount: low to high</option>
          </select>
        </label>
      </div>
      <div className="table-scroll admin-order-table-wrap">
        <table className="data-table admin-order-table">
          <thead>
            <tr>
              <th scope="col">Order</th>
              <th scope="col">Customer</th>
              <th scope="col">Date</th>
              <th scope="col">Amount</th>
              <th scope="col">Status</th>
              <th scope="col" className="admin-order-action-heading">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleOrders.map((order) => (
              <tr key={order.id}>
                <td data-label="Order">
                  <span className="admin-order-id">#{order.id}</span>
                </td>
                <td data-label="Customer">
                  <span className="admin-order-customer">
                    <span
                      className={`avatar admin-order-avatar is-${order.avatarClass}`}
                      aria-hidden="true"
                    >
                      {order.initials}
                    </span>
                    <span className="admin-order-customer__details">
                      <strong>{order.customer}</strong>
                      <small>{order.email}</small>
                    </span>
                  </span>
                </td>
                <td data-label="Date">{formatCalendarDate(order.date)}</td>
                <td className="numeric" data-label="Amount">{formatCurrency(order.amount, { currency: settings.currency })}</td>
                <td data-label="Status">
                  <span className={`badge is-${statusClass[order.status]}`}>
                    {order.status}
                  </span>
                </td>
                <td className="admin-order-action-cell" data-label="Actions">
                  <button
                    className="icon-button admin-order-action"
                    type="button"
                    aria-label={`More actions for ${order.id}`}
                    aria-haspopup="menu"
                    aria-expanded={openOrderMenu?.orderId === order.id}
                    onClick={(event) => toggleOrderMenu(event, order.id)}
                  >
                    <span className="admin-order-menu-dots" aria-hidden="true">
                      •••
                    </span>
                  </button>
                </td>
              </tr>
            ))}
            {visibleOrders.length === 0 && (
              <tr>
                <td className="admin-order-empty" colSpan={6}>
                  No orders match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="admin-order-pagination">
        <span>
          Showing {firstVisibleOrder}–{lastVisibleOrder} of{" "}
          {sortedOrders.length} orders
        </span>
        <div className="admin-order-pagination__controls">
          <button
            className="button"
            type="button"
            disabled={page <= 1}
            onClick={() => setCurrentPage(page - 1)}
          >
            Previous
          </button>
          {pageNumbers.map((pageNumber) => (
            <button
              className={`button${pageNumber === page ? " is-current" : ""}`}
              type="button"
              aria-current={pageNumber === page ? "page" : undefined}
              key={pageNumber}
              onClick={() => setCurrentPage(pageNumber)}
            >
              {pageNumber}
            </button>
          ))}
          <button
            className="button"
            type="button"
            disabled={page >= totalPages}
            onClick={() => setCurrentPage(page + 1)}
          >
            Next
          </button>
        </div>
        <label className="admin-order-page-size admin-order-select">
          <span>Rows per page</span>
          <select
            className="field"
            value={pageSize}
            onChange={(event) => updatePageSize(event.target.value)}
            aria-label="Orders per page"
          >
            <option value={4}>4</option>
            <option value={8}>8</option>
            <option value={12}>12</option>
          </select>
        </label>
      </div>
      {openOrderMenu &&
        createPortal(
          <div
            className="admin-order-actions-menu"
            role="menu"
            aria-label={`Actions for ${openOrderMenu.orderId}`}
            ref={menuRef}
            style={{ top: openOrderMenu.top, left: openOrderMenu.left }}
          >
            {onEditOrder && <button
              className="admin-order-actions-menu__item"
              type="button"
              role="menuitem"
              onClick={() => {
                const order = orders.find((item) => item.id === openOrderMenu.orderId);
                if (order) onEditOrder(order);
                setOpenOrderMenu(null);
              }}
            >
              Edit order
            </button>}
            <button
              className="admin-order-actions-menu__item"
              type="button"
              role="menuitem"
              onClick={() => {
                const statuses: OrderStatus[] = ["Pending", "Processing", "Completed"];
                updateData((current) => ({ ...current, orders: current.orders.map((order) => order.id === openOrderMenu.orderId ? { ...order, status: statuses[(statuses.indexOf(order.status) + 1) % statuses.length] } : order) }));
                setOpenOrderMenu(null);
              }}
            >
              Change status
            </button>
            <button
              className="admin-order-actions-menu__item is-danger"
              type="button"
              role="menuitem"
              onClick={() => {
                if (onDeleteOrder) {
                  onDeleteOrder(openOrderMenu.orderId);
                } else {
                  const order = orders.find((item) => item.id === openOrderMenu.orderId);
                  if (order && window.confirm(`Delete order ${order.id}?`)) {
                    updateData((current) => ({
                      ...current,
                      products: applyOrderInventoryChange(current.products, order, 1),
                      orders: current.orders.filter((item) => item.id !== order.id),
                    }));
                  }
                }
                setOpenOrderMenu(null);
              }}
            >
              Delete order
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}
