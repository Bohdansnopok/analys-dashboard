"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/app/admin/actions";
import "@/app/admin/admin.css";

export default function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordReset,
    {},
  );

  return (
    <section className="admin-login" aria-labelledby="forgot-password-title">
      <div className="admin-login__heading">
        <span className="admin-login__eyebrow">MetricFlow</span>
        <h2 id="forgot-password-title">Reset your password</h2>
        <p>Enter the email address associated with your account.</p>
      </div>
      <form className="admin-login__form" action={formAction}>
        <label className="admin-login__field" htmlFor="reset-email">
          <span>Email</span>
          <input
            className="field"
            id="reset-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            autoFocus
            aria-describedby={
              state.error
                ? "reset-request-error"
                : state.message
                  ? "reset-request-message"
                  : undefined
            }
          />
        </label>
        {state.error && (
          <p className="admin-login__error" id="reset-request-error" role="alert">
            {state.error}
          </p>
        )}
        {state.message && (
          <p
            className="admin-login__hint"
            id="reset-request-message"
            role="status"
          >
            {state.message}
          </p>
        )}
        <button
          className="button is-primary admin-login__submit"
          type="submit"
          disabled={isPending}
        >
          {isPending ? "Sending…" : "Send reset link"}
        </button>
      </form>
      <p className="admin-login__switch">
        <Link href="/login">Back to sign in</Link>
      </p>
    </section>
  );
}
