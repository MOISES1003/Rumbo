"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import messages from "../../messages/es.json";
import { authClient } from "../../lib/auth-client";

export default function RegisterPage() {
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setIsPending(true);
    const formData = new FormData(event.currentTarget);
    const result = await authClient.signUp.email({
      name: String(formData.get("name")),
      email: String(formData.get("email")),
      password: String(formData.get("password")),
      callbackURL: "/onboarding",
    });
    setIsPending(false);
    if (result.error) {
      setError(result.error.message ?? messages.auth.register.error);
      return;
    }
    window.location.assign("/onboarding");
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="register-title">
        <Link className="brand" href="/">{messages.brand.name}</Link>
        <h1 id="register-title">{messages.auth.register.title}</h1>
        <p className="muted">{messages.auth.register.description}</p>
        <form className="form" onSubmit={handleSubmit}>
          <div className="field"><label htmlFor="name">{messages.auth.register.name}</label><input id="name" name="name" autoComplete="name" required /></div>
          <div className="field"><label htmlFor="email">{messages.auth.register.email}</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
          <div className="field"><label htmlFor="password">{messages.auth.register.password}</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required /></div>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button className="button" disabled={isPending} type="submit">{isPending ? messages.auth.common.loading : messages.auth.register.submit}</button>
        </form>
        <p className="auth-footer">{messages.auth.register.loginPrompt} <Link href="/login">{messages.auth.register.loginLink}</Link></p>
      </section>
    </main>
  );
}
