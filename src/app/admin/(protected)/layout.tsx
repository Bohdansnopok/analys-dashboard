import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAdminSessionUser } from "@/lib/admin-auth";

export const instant = false;

async function AdminGuard({ children }: { children: ReactNode }) {
  await connection();

  if (!(await getAdminSessionUser())) {
    redirect("/admin/login");
  }

  return children;
}

export default function ProtectedAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
