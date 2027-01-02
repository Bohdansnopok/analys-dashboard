import { connection } from "next/server";
import type { ReactNode } from "react";
import { getAdminSessionUser } from "@/lib/admin-auth";
import { readWorkspaceSection } from "@/lib/admin-db";
import { AccountProfileProvider } from "@/components/account-profile/account-profile";
import { DashboardDataProvider } from "@/components/dashboard-data/dashboard-data";
import { DashboardSettingsProvider } from "@/components/dashboard-settings/dashboard-settings";

export default async function WorkspaceProviders({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const profile = await getAdminSessionUser();
  if (!profile) return children;

  const settings = await readWorkspaceSection(profile.id, "settings");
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
      <DashboardDataProvider
        key={`dashboard-${profile.id}`}
        initialData={await readWorkspaceSection(profile.id, "dashboard")}
      >
        <DashboardSettingsProvider
          key={`settings-${profile.id}`}
          initialSettings={initialSettings}
        >
          {children}
        </DashboardSettingsProvider>
      </DashboardDataProvider>
    </AccountProfileProvider>
  );
}
