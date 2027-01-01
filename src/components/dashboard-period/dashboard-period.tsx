"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export const DASHBOARD_PERIODS = [
  "Last 7 days",
  "Last 30 days",
  "Last 90 days",
  "This year",
] as const;

export type DashboardPeriod = (typeof DASHBOARD_PERIODS)[number];

type DashboardPeriodContextValue = {
  period: DashboardPeriod;
  setPeriod: (period: DashboardPeriod) => void;
};

const DashboardPeriodContext =
  createContext<DashboardPeriodContextValue | null>(null);

export function DashboardPeriodProvider({ children }: { children: ReactNode }) {
  const [period, setPeriod] = useState<DashboardPeriod>("Last 30 days");
  const value = useMemo(() => ({ period, setPeriod }), [period]);

  return (
    <DashboardPeriodContext.Provider value={value}>
      {children}
    </DashboardPeriodContext.Provider>
  );
}

export function useDashboardPeriod() {
  const context = useContext(DashboardPeriodContext);

  if (!context) {
    throw new Error(
      "useDashboardPeriod must be used within DashboardPeriodProvider",
    );
  }

  return context;
}
