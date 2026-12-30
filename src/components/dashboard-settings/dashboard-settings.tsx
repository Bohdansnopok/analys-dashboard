"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type DashboardSettings = {
  profileName: string;
  profileRole: string;
  profileEmail: string;
  profilePhone: string;
  workspaceName: string;
  workspaceEmail: string;
  currency: string;
  timeZone: string;
  orderUpdates: boolean;
  lowInventoryAlerts: boolean;
  weeklySummary: boolean;
  twoFactorEnabled: boolean;
};

export const defaultDashboardSettings: DashboardSettings = {
  profileName: "Jordan Davis",
  profileRole: "Business owner",
  profileEmail: "jordan.davis@example.com",
  profilePhone: "+1 (555) 014-2088",
  workspaceName: "Northstar Goods",
  workspaceEmail: "hello@northstargoods.com",
  currency: "USD",
  timeZone: "America/New_York",
  orderUpdates: true,
  lowInventoryAlerts: true,
  weeklySummary: false,
  twoFactorEnabled: false,
};

type SettingsContextValue = {
  settings: DashboardSettings;
  updateSettings: (updates: Partial<DashboardSettings>) => void;
};

const DashboardSettingsContext = createContext<SettingsContextValue | null>(null);
const storageKey = "metricflow-dashboard-settings";

export function DashboardSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(defaultDashboardSettings);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) {
        setSettings({ ...defaultDashboardSettings, ...JSON.parse(stored) });
      }
    } catch {
      // Ignore unavailable or malformed local storage and keep the defaults.
    }
  }, []);

  function updateSettings(updates: Partial<DashboardSettings>) {
    setSettings((current) => {
      const next = { ...current, ...updates };
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  }

  return (
    <DashboardSettingsContext.Provider value={{ settings, updateSettings }}>
      {children}
    </DashboardSettingsContext.Provider>
  );
}

export function useDashboardSettings() {
  const context = useContext(DashboardSettingsContext);
  if (!context) {
    throw new Error("useDashboardSettings must be used inside DashboardSettingsProvider");
  }
  return context;
}
