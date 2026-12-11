"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function GoogleSignInButton() {
  const t = useTranslations("Auth");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signIn() {
    setPending(true);
    setFailed(false);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/onboarding",
      });
      if (result.error) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="auth-action">
      <p className="eyebrow">{t("stepOne")}</p>
      <button
        className="button button-primary"
        disabled={pending}
        onClick={signIn}
        type="button"
      >
        {pending ? t("signingIn") : t("signInWithGoogle")}
      </button>
      {failed ? (
        <p className="form-error" role="alert">
          {t("signInFailed")}
        </p>
      ) : null}
    </div>
  );
}
