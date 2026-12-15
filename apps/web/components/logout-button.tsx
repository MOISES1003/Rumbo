"use client";

import { useRouter } from "next/navigation";
import { authClient } from "../lib/auth-client";

export function LogoutButton({ label }: { label: string }) {
  const router = useRouter();

  async function handleLogout() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <button
      className="flex w-full items-center gap-2.5 rounded-control bg-transparent px-3 py-[11px] text-left text-text-muted hover:bg-surface-muted hover:text-primary-strong"
      type="button"
      onClick={handleLogout}
    >
      {label}
    </button>
  );
}
