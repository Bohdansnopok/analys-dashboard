import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAdminSessionUser } from "@/lib/admin-auth";
import Sidebar from "@/components/sidebar/sidebar";
import Header from "@/components/header/header";
import { AccountProfileProvider } from "@/components/account-profile/account-profile";
import { DashboardDataProvider } from "@/components/dashboard-data/dashboard-data";
import { DashboardSettingsProvider } from "@/components/dashboard-settings/dashboard-settings";
import { readWorkspaceSection } from "@/lib/admin-db";

export const instant = false;

async function SignedInSite({ children }: { children: ReactNode }) {
  await connection();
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

export default function SignedInSiteLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}><SignedInSite>{children}</SignedInSite></Suspense>;
}
