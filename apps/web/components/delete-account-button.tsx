"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "../lib/auth-client";

interface DeleteAccountButtonProps {
  label: string;
  confirmation: string;
  errorMessage: string;
}

export function DeleteAccountButton({ label, confirmation, errorMessage }: DeleteAccountButtonProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string>();

  async function handleDelete() {
    if (!window.confirm(confirmation)) return;
    setError(undefined);
    setIsPending(true);
    const response = await fetch("/api/account/delete", { method: "DELETE" });
    if (!response.ok) {
      setError(errorMessage);
      setIsPending(false);
      return;
    }
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div>
      <button
        className="flex w-full items-center gap-2.5 rounded-control bg-transparent px-3 py-[11px] text-left text-text-muted hover:bg-surface-muted hover:text-primary-strong disabled:cursor-wait disabled:opacity-65"
        disabled={isPending}
        type="button"
        onClick={handleDelete}
      >
        {label}
      </button>
      {error ? <p className="m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger" role="alert">{error}</p> : null}
    </div>
  );
}
