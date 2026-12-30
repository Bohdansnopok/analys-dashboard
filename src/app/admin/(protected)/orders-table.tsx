"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type MouseEvent } from "react";

type OrderStatus = "Completed" | "Processing" | "Pending";

type Order = {
  id: string;
  initials: string;
  customer: string;
  email: string;
  date: string;
  amount: number;
  status: OrderStatus;
  avatarClass: string;
};

type OrderMenuPosition = {
  orderId: string;
  top: number;
  left: number;
};

const sampleOrders: Order[] = [
  {
    id: "ORD-2048",
    initials: "AM",
    customer: "Alex Morgan",
    email: "alex.morgan@example.com",
    date: "2025-05-30",
    amount: 248,
    status: "Completed",
    avatarClass: "coral",
  },
  {
    id: "ORD-2047",
    initials: "SJ",
    customer: "Sarah Johnson",
    email: "sarah.johnson@example.com",
    date: "2025-05-29",
    amount: 129.5,
    status: "Processing",
    avatarClass: "lavender",
  },
  {
    id: "ORD-2046",
    initials: "DW",
    customer: "Daniel Wilson",
    email: "daniel.wilson@example.com",
    date: "2025-05-28",
    amount: 86,
    status: "Completed",
    avatarClass: "mint",
  },
  {
    id: "ORD-2045",
    initials: "EB",
    customer: "Emma Brown",
    email: "emma.brown@example.com",
    date: "2025-05-27",
    amount: 315,
    status: "Pending",
    avatarClass: "violet",
  },
  {
    id: "ORD-2044",
    initials: "NP",
    customer: "Noah Parker",
    email: "noah.parker@example.com",
    date: "2025-05-26",
    amount: 424,
    status: "Completed",
    avatarClass: "mint",
  },
  {
    id: "ORD-2043",
    initials: "MC",
    customer: "Mia Carter",
    email: "mia.carter@example.com",
    date: "2025-05-25",
    amount: 74.25,
    status: "Processing",
    avatarClass: "coral",
  },
  {
    id: "ORD-2042",
    initials: "LT",
    customer: "Lucas Turner",
    email: "lucas.turner@example.com",
    date: "2025-05-24",
    amount: 120,
    status: "Pending",
    avatarClass: "lavender",
  },
  {
    id: "ORD-2041",
    initials: "OR",
    customer: "Olivia Reed",
    email: "olivia.reed@example.com",
    date: "2025-05-23",
    amount: 890,
    status: "Completed",
    avatarClass: "violet",
  },
  {
    id: "ORD-2040",
    initials: "EB",
    customer: "Ethan Brooks",
    email: "ethan.brooks@example.com",
    date: "2025-05-22",
    amount: 179.99,
    status: "Processing",
    avatarClass: "mint",
  },
  {
    id: "ORD-2039",
    initials: "AG",
    customer: "Ava Green",
    email: "ava.green@example.com",
    date: "2025-05-21",
    amount: 64,
    status: "Completed",
    avatarClass: "coral",
  },
  {
    id: "ORD-2038",
    initials: "LH",
    customer: "Liam Hayes",
    email: "liam.hayes@example.com",
    date: "2025-05-20",
    amount: 245,
    status: "Pending",
    avatarClass: "lavender",
  },
  {
    id: "ORD-2037",
    initials: "SM",
    customer: "Sofia Miller",
    email: "sofia.miller@example.com",
    date: "2025-05-19",
    amount: 512,
    status: "Completed",
    avatarClass: "violet",
  },
];

const statusClass: Record<OrderStatus, string> = {
  Completed: "success",
  Processing: "warning",
  Pending: "neutral",
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const orderDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export default function AdminOrderTable() {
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
  const filteredOrders = sampleOrders.filter((order) => {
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
    const menuHeight = 88;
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
          <svg className="admin-order-select__icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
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
          <svg className="admin-order-select__icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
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
                <td data-label="Date">{orderDate.format(new Date(`${order.date}T00:00:00Z`))}</td>
                <td className="numeric" data-label="Amount">{currency.format(order.amount)}</td>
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
          <svg className="admin-order-select__icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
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
            <button
              className="admin-order-actions-menu__item"
              type="button"
              role="menuitem"
              //   onClick={() => { toggleOrderMenu(null, openOrderMenu.orderId); }}
            >
              Change status
            </button>
            <button
              className="admin-order-actions-menu__item is-danger"
              type="button"
              role="menuitem"
            >
              Delete order
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}
