"use client";

import { useEffect, useRef, useState } from "react";
import "./header.css";

export default function Header() {
  const [selectedRange, setSelectedRange] = useState("Last 30 days");
  const [openMenu, setOpenMenu] = useState<"range" | "export" | null>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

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
          <h1 className="header__title">Overview</h1>
          <p className="header__subtitle">
            Here&apos;s what&apos;s happening with your business today.
          </p>
        </div>
        <div className="header__actions" ref={actionsRef}>
          <div className="header__menu-wrap">
            <button
              className="button header__range"
              type="button"
              aria-expanded={openMenu === "range"}
              aria-haspopup="menu"
              aria-controls="header-range-menu"
              onClick={() => setOpenMenu(openMenu === "range" ? null : "range")}
            >
              <svg aria-hidden="true" viewBox="0 0 16 16">
                <circle cx="8" cy="8" r="5.5" />
                <path d="M8 4.8v3.5l2.2 1.3" />
              </svg>
              <span>{selectedRange}</span>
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
                {[
                  "Last 7 days",
                  "Last 30 days",
                  "Last 90 days",
                  "This year",
                ].map((range) => (
                  <button
                    className="header__dropdown-item"
                    type="button"
                    role="menuitemradio"
                    aria-checked={selectedRange === range}
                    key={range}
                    onClick={() => {
                      setSelectedRange(range);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{range}</span>
                    {selectedRange === range && (
                      <span aria-hidden="true">✓</span>
                    )}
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
                  onClick={() => setOpenMenu(null)}
                >
                  Export as CSV
                </button>
                <button
                  className="header__dropdown-item"
                  type="button"
                  role="menuitem"
                  onClick={() => setOpenMenu(null)}
                >
                  Export as PDF
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
