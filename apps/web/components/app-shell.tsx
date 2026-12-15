import Link from "next/link";
import type { ReactNode } from "react";
import messages from "../messages/es.json";
import { DeleteAccountButton } from "./delete-account-button";
import { LogoutButton } from "./logout-button";

/**
 * Shared app shell (sidebar + main column) for authenticated student pages.
 * Server component; interactive buttons are client islands.
 */
export function AppShell({
  active,
  showAdminLink = false,
  children,
}: {
  active: "dashboard" | "modules" | "settings";
  showAdminLink?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Navegación principal">
        <span className="brand">{messages.brand.name}</span>
        <nav>
          <Link className={active === "dashboard" ? "nav-item active" : "nav-item"} href="/dashboard" aria-current={active === "dashboard" ? "page" : undefined}>
            {messages.dashboard.title}
          </Link>
          <Link className={active === "modules" ? "nav-item active" : "nav-item"} href="/modules" aria-current={active === "modules" ? "page" : undefined}>
            {messages.modules.title}
          </Link>
          {showAdminLink && (
            <Link className="nav-item" href="/admin">
              {messages.dashboard.admin}
            </Link>
          )}
        </nav>
        <div className="sidebar-footer">
          <Link className="nav-item" href="/profile">
            {messages.dashboard.profile}
          </Link>
          <Link className="nav-item" href="/credentials">
            {messages.dashboard.credentials}
          </Link>
          <Link className="nav-item" href="/settings" aria-current={active === "settings" ? "page" : undefined}>
            {messages.dashboard.settings}
          </Link>
          <LogoutButton label={messages.dashboard.logout} />
          <DeleteAccountButton
            label={messages.dashboard.deleteAccount}
            confirmation={messages.dashboard.deleteConfirmation}
            errorMessage={messages.dashboard.deleteError}
          />
        </div>
      </aside>
      <div className="mobile-menu">
        <span className="brand">{messages.brand.name}</span>
      </div>
      <main className="main-content">{children}</main>
    </div>
  );
}
