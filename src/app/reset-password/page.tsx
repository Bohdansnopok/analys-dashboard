import { Suspense } from "react";
import { connection } from "next/server";
import ResetPasswordForm from "./reset-password-form";
import "@/app/admin/admin.css";

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

function ResetPasswordFallback() {
  return (
    <section className="admin-login" aria-busy="true">
      <div className="admin-login__heading">
        <span className="admin-login__eyebrow">MetricFlow</span>
        <h2>Choose a new password</h2>
        <p>Loading password reset form…</p>
      </div>
    </section>
  );
}

async function ResetPasswordContent({ searchParams }: ResetPasswordPageProps) {
  await connection();
  const params = await searchParams;
  const token = Array.isArray(params.token) ? params.token[0] : params.token;

  return <ResetPasswordForm token={token ?? ""} />;
}

export default function ResetPasswordPage(props: ResetPasswordPageProps) {
  return (
    <main className="admin-auth-page">
      <Suspense fallback={<ResetPasswordFallback />}>
        <ResetPasswordContent searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
