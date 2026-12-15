"use client";

import { useMutation } from "@tanstack/react-query";
import { Button } from "@rumbo/ui";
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
    <main className="grid min-h-screen place-items-center p-6">
      <section className="w-full max-w-[440px] rounded-panel border border-border bg-surface p-9 shadow-[0_18px_50px_rgb(27,30,43,0.08)] max-md:p-[28px_22px]" aria-labelledby="onboarding-title">
        <span className="font-bold tracking-[-0.02em] text-primary">{messages.brand.name}</span>
        <p className="muted">
          {copy.eyebrow} · {copy.step}
        </p>
        <h1 id="onboarding-title" className="mt-3 mb-2 text-[clamp(1.75rem,4vw,2.25rem)]">{copy.title}</h1>
        <p className="muted">{copy.description}</p>
        <div className="mt-7 grid gap-4">
          <Button disabled={exploreMutation.isPending} onClick={() => exploreMutation.mutate()}>
            {exploreMutation.isPending ? messages.auth.common.loading : copy.explore}
          </Button>
          <Link className="button secondary" href="/profile">
            {copy.profile}
          </Link>
          <p className="muted">{copy.exploreDescription}</p>
          {exploreMutation.isError ? (
            <p className="form-error" role="alert">
              {copy.exploreError}
            </p>
          ) : null}
          <Button variant="secondary" onClick={signOut}>
            {copy.back}
          </Button>
        </div>
      </section>
    </main>
  );
}
