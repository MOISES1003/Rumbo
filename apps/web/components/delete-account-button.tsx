"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function DeleteAccountButton() {
  const t = useTranslations("Dashboard");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function deleteAccount() {
    if (!window.confirm(t("confirmDeletion"))) return;
    setPending(true);
    setFailed(false);

    try {
      const response = await fetch("/api/account", { method: "DELETE" });
      if (!response.ok) {
        setFailed(true);
        return;
      }
      await authClient.signOut();
      router.replace("/");
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="auth-action">
      <button
        className="button button-danger"
        disabled={pending}
        onClick={deleteAccount}
        type="button"
      >
        {pending ? t("deleting") : t("deleteAccount")}
      </button>
      {failed ? (
        <p className="form-error" role="alert">
          {t("deleteFailed")}
        </p>
      ) : null}
    </div>
  );
}
