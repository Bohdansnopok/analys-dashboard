import Sidebar from "@/components/sidebar/sidebar";
import Header from "@/components/header/header";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAdminSessionUser } from "@/lib/admin-auth";

export const instant = false;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await connection();
  const profile = await getAdminSessionUser();
  if (!profile) redirect("/login");

  return (
    <div className="site-wrapper flex">
      <Sidebar />
      <main>
        <Header />
        {children}
      </main>
    </div>
  );
}
