import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAdminSessionUser } from "@/lib/admin-auth";
import Sidebar from "@/components/sidebar/sidebar";
import Header from "@/components/header/header";
import { AccountProfileProvider } from "@/components/account-profile/account-profile";

export const instant = false;

async function SignedInSite({ children }: { children: ReactNode }) {
  await connection();
  const profile = await getAdminSessionUser();
  if (!profile) redirect("/login");

  return (
    <AccountProfileProvider initialProfile={profile}>
      <div className="site-wrapper flex">
        <Sidebar />
        <main>
          <Header />
          {children}
        </main>
      </div>
    </AccountProfileProvider>
  );
}

export default function SignedInSiteLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}><SignedInSite>{children}</SignedInSite></Suspense>;
}
