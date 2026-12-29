"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAdmin } from "../../actions";
import "../../admin.css";

export default function AdminLoginForm() {
  const [state, formAction, isPending] = useActionState(loginAdmin, {});

  return (
    <section className="admin-login" aria-labelledby="admin-login-title">
      <div className="admin-login__heading">
        <span className="admin-login__eyebrow">MetricFlow</span>
        <h2 id="admin-login-title">Sign in</h2>
        <p>Sign in to your admin profile.</p>
      </div>
      <form className="admin-login__form" action={formAction}>
        <label className="admin-login__field" htmlFor="admin-username">
          <span>Username</span>
          <input
            className="field"
            id="admin-username"
            name="username"
            type="text"
            autoComplete="username"
            minLength={3}
            maxLength={32}
            pattern="(?:[A-Za-z0-9._]|-){3,32}"
            required
            autoFocus
            aria-describedby={state.error ? "admin-login-error" : undefined}
          />
        </label>
        <label className="admin-login__field" htmlFor="admin-password">
          <span>Password</span>
          <input
            className="field"
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            minLength={4}
            maxLength={128}
            required
            aria-describedby={state.error ? "admin-login-error" : undefined}
          />
        </label>
        {state.error && (
          <p className="admin-login__error" id="admin-login-error" role="alert">
            {state.error}
          </p>
        )}
        <button
          className="button is-primary admin-login__submit"
          type="submit"
          disabled={isPending}
        >
          {isPending ? "Checking…" : "Sign in"}
        </button>
      </form>
      <p className="admin-login__switch">
        New here? <Link href="/admin/register">Create an admin profile</Link>
      </p>
    </section>
  );
}
