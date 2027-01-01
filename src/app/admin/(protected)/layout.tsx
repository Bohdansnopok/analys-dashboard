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
  const settings = readWorkspaceSection(profile.id, "settings");
  const initialSettings =
    settings && typeof settings === "object"
      ? {
          ...(settings as Record<string, unknown>),
          profileName:
            (settings as { profileName?: unknown }).profileName
            || profile.profileName
            || "",
          profileAvatarDataUrl:
            (settings as { profileAvatarDataUrl?: unknown }).profileAvatarDataUrl
            || profile.avatarDataUrl
            || "",
        }
      : {
          profileName: profile.profileName || "",
          profileAvatarDataUrl: profile.avatarDataUrl || "",
        };

  return (
    <AccountProfileProvider key={profile.id} initialProfile={profile}>
      <DashboardDataProvider key={`dashboard-${profile.id}`} initialData={readWorkspaceSection(profile.id, "dashboard")}>
        <DashboardSettingsProvider key={`settings-${profile.id}`} initialSettings={initialSettings}>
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
