import { logoutAdmin } from "../actions";
import { getAdminSessionUser } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import "../admin.css";

export default async function AdminPage() {
  const account = await getAdminSessionUser();
  if (!account) redirect("/admin/login");

  return (
    <section className="container admin-panel">
      <div className="admin-panel__heading">
        <div>
          <span className="admin-login__eyebrow">@{account.username}</span>
          <h2>Admin panel</h2>
        </div>
        <form action={logoutAdmin}>
          <button className="button" type="submit">
            Sign out
          </button>
        </form>
      </div>
      <p className="admin-panel__placeholder">
        This admin space belongs to @{account.username}. Admin tools will be
        added here.
      </p>
    </section>
  );
}
