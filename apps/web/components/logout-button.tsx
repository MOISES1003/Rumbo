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

  return <button className="nav-item" type="button" onClick={handleLogout}>{label}</button>;
}
