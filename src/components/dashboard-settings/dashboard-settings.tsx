"use client";

import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { saveWorkspaceSection } from "@/app/admin/actions";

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
};

type SettingsContextValue = {
  settings: DashboardSettings;
  updateSettings: (updates: Partial<DashboardSettings>) => void;
  persistence: "saved" | "saving" | "error";
};

const DashboardSettingsContext = createContext<SettingsContextValue | null>(null);
const storageKey = "metricflow-dashboard-settings";

export function DashboardSettingsProvider({ children, initialSettings = null }: { children: ReactNode; initialSettings?: unknown }) {
  const [settings, setSettings] = useState(() => ({ ...defaultDashboardSettings, ...(initialSettings && typeof initialSettings === "object" ? initialSettings : {}) } as DashboardSettings));
  const settingsRef = useRef(settings);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const [persistence, setPersistence] = useState<"saved" | "saving" | "error">("saved");

  useEffect(() => {
    if (initialSettings) return;
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) {
        const next = { ...defaultDashboardSettings, ...JSON.parse(stored) };
        settingsRef.current = next;
        startTransition(() => setSettings(next));
        saveQueue.current = saveQueue.current.then(async () => {
          const result = await saveWorkspaceSection("settings", next);
          setPersistence(result.success ? "saved" : "error");
          if (result.success) window.localStorage.removeItem(storageKey);
        }).catch(() => setPersistence("error"));
      }
    } catch {
      // Keep server-provided settings if legacy browser data is unavailable.
    }
  }, [initialSettings]);

  const updateSettings = useCallback((updates: Partial<DashboardSettings>) => {
    const next = { ...settingsRef.current, ...updates };
    settingsRef.current = next;
    setSettings(next);
    setPersistence("saving");
    saveQueue.current = saveQueue.current.then(async () => {
      const result = await saveWorkspaceSection("settings", next);
      setPersistence(result.success ? "saved" : "error");
    }).catch(() => setPersistence("error"));
  }, []);

  const value = useMemo(() => ({ settings, updateSettings, persistence }), [settings, updateSettings, persistence]);

  return (
    <DashboardSettingsContext.Provider value={value}>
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
