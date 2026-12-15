"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  ChevronsLeft,
  ChevronsRight,
  FolderOpen,
  KeyRound,
  LayoutDashboard,
  Menu,
  Settings as SettingsIcon,
  ShieldCheck,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import messages from "../messages/es.json";
import { DeleteAccountButton } from "./delete-account-button";
import { LogoutButton } from "./logout-button";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  current?: boolean;
}

const toggleButtonClasses =
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-control border border-border bg-surface-muted text-text-muted";

/**
 * Authenticated app shell (spec M12 §5): collapsible sidebar on desktop and an
 * accessible drawer on mobile (overlay, Escape, focus trap, close on navigate).
 * Styled with Tailwind utilities over the @rumbo/ui design tokens.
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
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const mainNav: NavItem[] = [
    { href: "/dashboard", label: messages.dashboard.title, icon: LayoutDashboard, current: active === "dashboard" },
    { href: "/modules", label: messages.modules.title, icon: FolderOpen, current: active === "modules" },
    ...(showAdminLink ? [{ href: "/admin", label: messages.dashboard.admin, icon: ShieldCheck }] : []),
  ];
  const footerNav: NavItem[] = [
    { href: "/profile", label: messages.dashboard.profile, icon: UserRound },
    { href: "/credentials", label: messages.dashboard.credentials, icon: KeyRound },
    { href: "/settings", label: messages.dashboard.settings, icon: SettingsIcon, current: active === "settings" },
  ];

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    closeButtonRef.current?.focus();
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  /** Simple focus trap for the mobile drawer (Tab cycles inside it). */
  function handleDrawerKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab" || !drawerRef.current) return;
    const focusable = Array.from(
      drawerRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'),
    );
    if (focusable.length === 0) return;
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function renderNavItems(items: NavItem[]) {
    return items.map((item) => {
      const Icon = item.icon;
      return (
        <Link
          key={item.href}
          className={`flex items-center gap-2.5 rounded-control px-3 py-[11px] text-text-muted hover:bg-surface-muted hover:text-primary-strong ${
            item.current ? "bg-surface-muted font-bold text-primary-strong" : ""
          } ${collapsed ? "justify-center px-2" : ""}`}
          href={item.href}
          aria-current={item.current ? "page" : undefined}
          title={item.label}
        >
          <Icon size={20} aria-hidden="true" />
          <span className={collapsed ? "hidden" : undefined}>{item.label}</span>
        </Link>
      );
    });
  }

  function renderFooter() {
    return (
      <div className="mt-auto grid gap-3">
        {renderNavItems(footerNav)}
        <LogoutButton label={messages.dashboard.logout} />
        <DeleteAccountButton
          label={messages.dashboard.deleteAccount}
          confirmation={messages.dashboard.deleteConfirmation}
          errorMessage={messages.dashboard.deleteError}
        />
      </div>
    );
  }

  return (
    <div className={`grid min-h-screen max-md:block ${collapsed ? "md:grid-cols-[72px_1fr]" : "md:grid-cols-[264px_1fr]"}`}>
      <aside aria-label="Navegación principal" className={`flex flex-col gap-6 border-r border-border bg-surface py-6 max-md:hidden ${collapsed ? "px-2" : "px-4"}`}>
        <div className={`flex items-center gap-2 ${collapsed ? "justify-center" : "justify-between"}`}>
          <span className="font-bold tracking-[-0.02em] text-primary">
            <span className={collapsed ? "hidden" : undefined}>{messages.brand.name}</span>
          </span>
          <button
            className={toggleButtonClasses}
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? messages.nav.expand : messages.nav.collapse}
            aria-expanded={!collapsed}
            title={collapsed ? messages.nav.expand : messages.nav.collapse}
          >
            {collapsed ? <ChevronsRight size={20} aria-hidden="true" /> : <ChevronsLeft size={20} aria-hidden="true" />}
          </button>
        </div>
        <nav className="grid gap-1.5">{renderNavItems(mainNav)}</nav>
        {renderFooter()}
      </aside>

      <div className="flex items-center gap-3 border-b border-border bg-surface px-5 py-4 md:hidden">
        <button type="button" className={toggleButtonClasses} onClick={() => setMobileOpen(true)} aria-label={messages.nav.menu} aria-expanded={mobileOpen}>
          <Menu size={22} aria-hidden="true" />
        </button>
        <span className="font-bold tracking-[-0.02em] text-primary">{messages.brand.name}</span>
      </div>

      {mobileOpen && (
        <>
          <button className="fixed inset-0 z-50 border-0 bg-slate-900/45" type="button" aria-label={messages.nav.close} onClick={() => setMobileOpen(false)} />
          <aside
            ref={drawerRef}
            className="animate-in fixed inset-y-0 left-0 z-[60] flex w-[min(280px,85vw)] flex-col gap-6 border-r border-border bg-surface p-5 shadow-overlay duration-[250ms] slide-in-from-left"
            aria-label="Navegación principal"
            onKeyDown={handleDrawerKeyDown}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold tracking-[-0.02em] text-primary">{messages.brand.name}</span>
              <button ref={closeButtonRef} className={toggleButtonClasses} type="button" onClick={() => setMobileOpen(false)} aria-label={messages.nav.close}>
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <nav className="grid gap-1.5">{renderNavItems(mainNav)}</nav>
            {renderFooter()}
          </aside>
        </>
      )}

      <main className="mx-auto w-full max-w-[1100px] px-[clamp(24px,5vw,72px)] py-10 max-md:px-5 max-md:py-8">{children}</main>
    </div>
  );
}
