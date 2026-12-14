"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import messages from "../../messages/es.json";
import { authClient } from "../../lib/auth-client";

export default function OnboardingPage() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string>();

  async function exploreWithoutAi() {
    setIsPending(true);
    setError(undefined);
    const response = await fetch("/api/onboarding/explore", { method: "POST" });
    if (!response.ok) {
      setError("No pudimos guardar tu elección. Inténtalo de nuevo.");
      setIsPending(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  async function signOut() {
    await authClient.signOut();
    router.push("/");
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="onboarding-title">
        <span className="brand">{messages.brand.name}</span>
        <p className="muted">{messages.onboarding.eyebrow} · {messages.onboarding.step}</p>
        <h1 id="onboarding-title">{messages.onboarding.title}</h1>
        <p className="muted">{messages.onboarding.description}</p>
        <div className="form">
          <button className="button" disabled={isPending} type="button" onClick={exploreWithoutAi}>{isPending ? messages.auth.common.loading : messages.onboarding.explore}</button>
          <Link className="button secondary" href="/profile">{messages.onboarding.profile}</Link>
          <p className="muted">{messages.onboarding.exploreDescription}</p>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button className="button secondary" type="button" onClick={signOut}>{messages.onboarding.back}</button>
        </div>
      </section>
    </main>
  );
}
