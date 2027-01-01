import { connection } from "next/server";
import { isAdminAuthConfigured } from "@/lib/admin-auth";
import { getAdminDatabase } from "@/lib/admin-db";

export async function GET() {
  await connection();
  if (!isAdminAuthConfigured()) {
    return Response.json({ status: "not_ready" }, { status: 503 });
  }

  try {
    getAdminDatabase().prepare("SELECT 1").get();
    return Response.json({ status: "ok" }, { status: 200 });
  } catch {
    return Response.json({ status: "not_ready" }, { status: 503 });
  }
}
