import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAdminSessionUser } from "@/lib/admin-auth";

export const instant = false;

async function RedirectSignedInUsers({ children }: { children: ReactNode }) {
  await connection();
  if (await getAdminSessionUser()) redirect("/");
  return children;
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}><RedirectSignedInUsers>{children}</RedirectSignedInUsers></Suspense>;
}
