"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPassword } from "@/app/admin/actions";
import "@/app/admin/admin.css";

export default function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, isPending] = useActionState(resetPassword, {});

  return (
    <section className="admin-login" aria-labelledby="reset-password-title">
      <div className="admin-login__heading">
        <span className="admin-login__eyebrow">MetricFlow</span>
        <h2 id="reset-password-title">Choose a new password</h2>
        <p>Password reset links expire after 30 minutes and can only be used once.</p>
      </div>
      {!token ? (
        <p className="admin-login__error" role="alert">
          This password reset link is invalid or has expired. Request a new one.
        </p>
      ) : state.message ? (
        <p className="admin-login__hint" role="status">
          {state.message}
        </p>
      ) : (
        <form className="admin-login__form" action={formAction}>
          <input type="hidden" name="token" value={token} />
          <label className="admin-login__field" htmlFor="new-password">
            <span>New password</span>
            <input
              className="field"
              id="new-password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              autoFocus
              aria-describedby={state.error ? "reset-password-error" : undefined}
            />
          </label>
          <label className="admin-login__field" htmlFor="confirm-password">
            <span>Confirm new password</span>
            <input
              className="field"
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              aria-describedby={state.error ? "reset-password-error" : undefined}
            />
          </label>
          {state.error && (
            <p
              className="admin-login__error"
              id="reset-password-error"
              role="alert"
            >
              {state.error}
            </p>
          )}
          <button
            className="button is-primary admin-login__submit"
            type="submit"
            disabled={isPending}
          >
            {isPending ? "Updating…" : "Update password"}
          </button>
        </form>
      )}
      <p className="admin-login__switch">
        <Link href="/login">Back to sign in</Link>
        {!state.message && token && (
          <> · <Link href="/forgot-password">Request another link</Link></>
        )}
      </p>
    </section>
  );
}
