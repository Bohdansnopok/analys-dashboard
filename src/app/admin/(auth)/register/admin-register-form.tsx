"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAdmin } from "../../actions";
import "../../admin.css";

export default function AdminRegisterForm() {
  const [state, formAction, isPending] = useActionState(registerAdmin, {});

  return (
    <section className="admin-login" aria-labelledby="admin-register-title">
      <div className="admin-login__heading">
        <span className="admin-login__eyebrow">MetricFlow</span>
        <h2 id="admin-register-title">Create account</h2>
        <p>Choose a username and password for your MetricFlow workspace.</p>
      </div>
      <form className="admin-login__form" action={formAction}>
        <label className="admin-login__field" htmlFor="register-username">
          <span>Username</span>
          <input
            className="field"
            id="register-username"
            name="username"
            type="text"
            autoComplete="username"
            minLength={3}
            maxLength={32}
            pattern="(?:[A-Za-z0-9._]|-){3,32}"
            required
            autoFocus
            aria-describedby={state.error ? "admin-register-error" : undefined}
          />
        </label>
        <label className="admin-login__field" htmlFor="register-email">
          <span>Email</span>
          <input className="field" id="register-email" name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
        <label className="admin-login__field" htmlFor="register-password">
          <span>Password</span>
          <input
            className="field"
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={4}
            maxLength={128}
            required
            aria-describedby={
              state.error ? "admin-register-error" : "admin-password-hint"
            }
          />
        </label>
        <p className="admin-login__hint" id="admin-password-hint">
          Use at least 4 characters. A longer password is safer.
        </p>
        {state.error && (
          <p
            className="admin-login__error"
            id="admin-register-error"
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
          {isPending ? "Creating…" : "Create account"}
        </button>
      </form>
      <p className="admin-login__switch">
        Already registered? <Link href="/login">Sign in</Link>
      </p>
    </section>
  );
}
