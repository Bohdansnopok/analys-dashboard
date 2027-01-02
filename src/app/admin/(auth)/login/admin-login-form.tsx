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
        <p>Sign in to your account.</p>
      </div>
      <form className="admin-login__form" action={formAction}>
        <label className="admin-login__field" htmlFor="admin-identifier">
          <span>Username or email</span>
          <input
            className="field"
            id="admin-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            maxLength={254}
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
        <Link href="/forgot-password">Forgot your password?</Link>
      </p>
      <p className="admin-login__switch">
        New here? <Link href="/register">Create an account</Link>
      </p>
    </section>
  );
}
