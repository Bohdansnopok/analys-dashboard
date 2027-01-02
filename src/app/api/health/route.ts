import { connection } from "next/server";
import { isAdminAuthConfigured } from "@/lib/admin-auth";
import { checkAdminDatabase } from "@/lib/admin-db";

export async function GET() {
  await connection();
  if (!isAdminAuthConfigured()) {
    return Response.json({ status: "not_ready" }, { status: 503 });
  }

  try {
    await checkAdminDatabase();
    return Response.json({ status: "ok" }, { status: 200 });
  } catch (error) {
    console.error("Admin database health check failed.", error);
    return Response.json({ status: "not_ready" }, { status: 503 });
  }
}
