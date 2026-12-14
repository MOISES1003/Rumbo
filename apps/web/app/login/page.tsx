"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import messages from "../../messages/es.json";
import { authClient } from "../../lib/auth-client";

export default function LoginPage() {
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setIsPending(true);
    const formData = new FormData(event.currentTarget);
    const result = await authClient.signIn.email({
      email: String(formData.get("email")),
      password: String(formData.get("password")),
      callbackURL: "/dashboard",
    });
    setIsPending(false);
    if (result.error) {
      setError(result.error.message ?? messages.auth.login.error);
      return;
    }
    window.location.assign("/dashboard");
  }

  async function handleGoogle() {
    setError(undefined);
    const result = await authClient.signIn.social({ provider: "google", callbackURL: "/dashboard" });
    if (result.error) setError(result.error.message ?? messages.auth.login.error);
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <Link className="brand" href="/">{messages.brand.name}</Link>
        <h1 id="login-title">{messages.auth.login.title}</h1>
        <p className="muted">{messages.auth.login.description}</p>
        <form className="form" onSubmit={handleSubmit}>
          <div className="field"><label htmlFor="email">{messages.auth.login.email}</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
          <div className="field"><label htmlFor="password">{messages.auth.login.password}</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button className="button" disabled={isPending} type="submit">{isPending ? messages.auth.common.loading : messages.auth.login.submit}</button>
          <div className="divider">o</div>
          <button className="button secondary" type="button" onClick={handleGoogle}>{messages.auth.login.google}</button>
        </form>
        <p className="auth-footer">{messages.auth.login.registerPrompt} <Link href="/register">{messages.auth.login.registerLink}</Link></p>
      </section>
    </main>
  );
}
