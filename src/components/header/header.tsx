"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { logoutAdmin } from "@/app/admin/actions";
import { useDashboardData } from "@/components/dashboard-data/dashboard-data";
import { useDashboardSettings } from "@/components/dashboard-settings/dashboard-settings";
import { buildDashboardNotifications } from "@/lib/dashboard-notifications";
import {
  DASHBOARD_PERIODS,
  useDashboardPeriod,
} from "@/components/dashboard-period/dashboard-period";
import "./header.css";

const pageCopy: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Overview",
    subtitle: "Here's what's happening with your business today.",
  },
  "/orders": {
    title: "Orders",
    subtitle: "Manage and review your latest transactions.",
  },
  "/customers": {
    title: "Customers",
    subtitle: "View and manage your customer relationships.",
  },
  "/analytics": {
    title: "Analytics",
    subtitle: "Explore trends and performance over time.",
  },
  "/settings": {
    title: "Settings",
    subtitle: "Manage your workspace preferences.",
  },
  "/admin": {
    title: "Admin panel",
    subtitle: "Administrator access.",
  },
  "/admin/login": {
    title: "Admin sign in",
    subtitle: "Sign in to continue to the admin panel.",
  },
  "/admin/register": {
    title: "Create admin profile",
    subtitle: "Set up your individual admin profile.",
  },
};

export default function Header() {
  const [openMenu, setOpenMenu] = useState<"range" | "export" | "notifications" | null>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const { period, setPeriod } = useDashboardPeriod();
  const { data, updateData } = useDashboardData();
  const { settings } = useDashboardSettings();
  const pathname = usePathname();
  const currentPage = pageCopy[pathname] ?? pageCopy["/"];
  const isAdminRoute = pathname.startsWith("/admin");
  const notifications = buildDashboardNotifications(data, settings);
  const unreadNotifications = notifications.filter((item) => !data.readNotificationIds.includes(item.id));

  function markNotificationsRead(ids: string[]) {
    if (ids.length === 0) return;
    updateData((current) => ({
      ...current,
      readNotificationIds: [...new Set([...current.readNotificationIds, ...ids])].slice(-500),
    }));
  }

  function exportCsv() {
    const rows: string[][] = [
      ["Type", "Date", "Reference", "Customer or category", "Status", "Amount", "Details"],
      ...data.orders.map((order) => ["Order", order.date, order.id, order.customer, order.status, String(order.amount), [order.email, order.items?.map((item) => `${item.quantity} × ${item.productName}`).join("; "), order.details].filter(Boolean).join(" · ")]),
      ...data.incomeRecords.map((record) => ["Income", record.date, record.id, record.category, "", String(record.amount), [record.payee, record.paymentMethod, record.details].filter(Boolean).join(" · ")]),
      ...data.expenseRecords.map((record) => ["Expense", record.date, record.id, record.category, "", String(record.amount), [record.payee, record.paymentMethod, record.details].filter(Boolean).join(" · ")]),
    ];
    const csv = rows.map((row) => row.map((cell) => {
      const safeCell = /^[=+@\-\t\r]/.test(cell) ? `'${cell}` : cell;
      return `"${safeCell.replaceAll('"', '""')}"`;
    }).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `metricflow-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setOpenMenu(null);
  }

  function exportPdf() {
    setOpenMenu(null);
    window.setTimeout(() => window.print(), 0);
  }

  useEffect(() => {
    if (!openMenu) return;

    function handlePointerDown(event: MouseEvent) {
      if (!actionsRef.current?.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenMenu(null);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  return (
    <header className="header">
      <div className="container flex">
        <div className="header__left flex-col">
          <h1 className="header__title">{currentPage.title}</h1>
          <p className="header__subtitle">{currentPage.subtitle}</p>
        </div>
        <div className="header__actions" ref={actionsRef}>
          {!isAdminRoute && pathname !== "/settings" && <>

            <div className="header__menu-wrap">
              <button
                className="button header__range"
                type="button"
                aria-expanded={openMenu === "range"}
                aria-haspopup="menu"
                aria-controls="header-range-menu"
                onClick={() =>
                  setOpenMenu(openMenu === "range" ? null : "range")
                }
              >
                <svg aria-hidden="true" viewBox="0 0 16 16">
                  <circle cx="8" cy="8" r="5.5" />
                  <path d="M8 4.8v3.5l2.2 1.3" />
                </svg>
                <span>{period}</span>
                <svg
                  className="header__chevron"
                  aria-hidden="true"
                  viewBox="0 0 12 12"
                >
                  <path d="m3 4.5 3 3 3-3" />
                </svg>
              </button>
              {openMenu === "range" && (
                <div
                  className="header__dropdown"
                  id="header-range-menu"
                  role="menu"
                  aria-label="Choose date range"
                >
                  {DASHBOARD_PERIODS.map((range) => (
                    <button
                      className="header__dropdown-item"
                      type="button"
                      role="menuitemradio"
                      aria-checked={period === range}
                      key={range}
                      onClick={() => {
                        setPeriod(range);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{range}</span>
                      {period === range && <span aria-hidden="true">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="header__menu-wrap">
              <button
                className="button is-primary header__export"
                type="button"
                aria-expanded={openMenu === "export"}
                aria-haspopup="menu"
                aria-controls="header-export-menu"
                onClick={() =>
                  setOpenMenu(openMenu === "export" ? null : "export")
                }
              >
                <svg aria-hidden="true" viewBox="0 0 16 16">
                  <path d="M8 3v10M3 8h10" />
                </svg>
                <span>Export report</span>
              </button>
              {openMenu === "export" && (
                <div
                  className="header__dropdown header__dropdown--right"
                  id="header-export-menu"
                  role="menu"
                  aria-label="Export report"
                >
                  <button
                    className="header__dropdown-item"
                    type="button"
                    role="menuitem"
                    onClick={exportCsv}
                  >
                    Export as CSV
                  </button>
                  <button
                    className="header__dropdown-item"
                    type="button"
                    role="menuitem"
                    onClick={exportPdf}
                  >
                    Export as PDF
                  </button>
                </div>
              )}
            </div>
          </>}
          <div className="header__menu-wrap">
            <button
              className="button header__notifications"
              type="button"
              aria-expanded={openMenu === "notifications"}
              aria-controls="header-notifications-menu"
              onClick={() => setOpenMenu(openMenu === "notifications" ? null : "notifications")}
            >
              <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3.2 6.5a4.8 4.8 0 0 1 9.6 0c0 5.1 1.7 5.1 1.7 6.1H1.5c0-1 1.7-1 1.7-6.1ZM6.2 14h3.6" /></svg>
              <span>Notifications</span>
              {unreadNotifications.length > 0 && <span className="header__notification-count">{unreadNotifications.length}</span>}
            </button>
            {openMenu === "notifications" && <section className="header__dropdown header__dropdown--right header__notifications-panel" id="header-notifications-menu" aria-label="Workspace notifications">
              <div className="header__notifications-heading">
                <strong>Notifications</strong>
                {unreadNotifications.length > 0 && <button className="header__notifications-read-all" type="button" onClick={() => markNotificationsRead(unreadNotifications.map((item) => item.id))}>Mark all read</button>}
              </div>
              {notifications.length === 0 && <p className="header__notifications-empty">No notifications. Enable alerts in Settings or add workspace records.</p>}
              {notifications.map((notification) => {
                const isRead = data.readNotificationIds.includes(notification.id);
                return <button className={`header__notification${isRead ? " is-read" : ""}`} type="button" key={notification.id} onClick={() => markNotificationsRead([notification.id])}>
                  <span className="header__notification-title">{!isRead && <i aria-hidden="true" />}{notification.title}</span>
                  <span className="header__notification-body">{notification.body}</span>
                  <span className="header__notification-date">{notification.date}</span>
                </button>;
              })}
            </section>}
          </div>
          <form action={logoutAdmin}>
            <button className="button header__logout" type="submit">Sign out</button>
          </form>
        </div>
      </div>
    </header>
  );
}
