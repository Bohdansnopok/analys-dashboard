import Sidebar from "@/components/sidebar/sidebar";
import Header from "@/components/header/header";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAdminSessionUser } from "@/lib/admin-auth";
import { readWorkspaceSection } from "@/lib/admin-db";
import { AccountProfileProvider } from "@/components/account-profile/account-profile";
import { DashboardDataProvider } from "@/components/dashboard-data/dashboard-data";
import { DashboardSettingsProvider } from "@/components/dashboard-settings/dashboard-settings";

export const instant = false;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const profile = await getAdminSessionUser();
  if (!profile) redirect("/login");

  return (
    <AccountProfileProvider key={profile.id} initialProfile={profile}>
      <DashboardDataProvider key={`dashboard-${profile.id}`} initialData={readWorkspaceSection(profile.id, "dashboard")}>
        <DashboardSettingsProvider key={`settings-${profile.id}`} initialSettings={readWorkspaceSection(profile.id, "settings")}>
          <div className="site-wrapper flex">
            <Sidebar />
            <main>
              <Header />
              {children}
            </main>
          </div>
        </DashboardSettingsProvider>
      </DashboardDataProvider>
    </AccountProfileProvider>
  );
}
