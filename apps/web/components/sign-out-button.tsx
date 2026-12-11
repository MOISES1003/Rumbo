"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const t = useTranslations("Dashboard");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setFailed(true);
        return;
      }
      router.replace("/");
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="auth-action">
      <button
        className="button button-secondary"
        disabled={pending}
        onClick={signOut}
        type="button"
      >
        {pending ? t("signingOut") : t("signOut")}
      </button>
      {failed ? (
        <p className="form-error" role="alert">
          {t("signOutFailed")}
        </p>
      ) : null}
    </div>
  );
}
