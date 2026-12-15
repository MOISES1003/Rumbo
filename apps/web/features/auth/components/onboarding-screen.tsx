"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import messages from "../../../messages/es.json";
import { authClient } from "../../../lib/auth-client";

/** M1 onboarding choice: explore without AI (profile/key can be completed later). */
export function OnboardingScreen() {
  const router = useRouter();
  const copy = messages.onboarding;

  const exploreMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/onboarding/explore", { method: "POST" });
      if (!response.ok) throw new Error("EXPLORE_FAILED");
      return response.json();
    },
    onSuccess: () => {
      router.push("/dashboard");
      router.refresh();
    },
  });

  async function signOut() {
    await authClient.signOut();
    router.push("/");
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="onboarding-title">
        <span className="brand">{messages.brand.name}</span>
        <p className="muted">
          {copy.eyebrow} · {copy.step}
        </p>
        <h1 id="onboarding-title">{copy.title}</h1>
        <p className="muted">{copy.description}</p>
        <div className="form">
          <button className="button" disabled={exploreMutation.isPending} type="button" onClick={() => exploreMutation.mutate()}>
            {exploreMutation.isPending ? messages.auth.common.loading : copy.explore}
          </button>
          <Link className="button secondary" href="/profile">
            {copy.profile}
          </Link>
          <p className="muted">{copy.exploreDescription}</p>
          {exploreMutation.isError ? (
            <p className="form-error" role="alert">
              {copy.exploreError}
            </p>
          ) : null}
          <button className="button secondary" type="button" onClick={signOut}>
            {copy.back}
          </button>
        </div>
      </section>
    </main>
  );
}
