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

/**
 * Authenticated app shell (spec M12 §5): collapsible sidebar on desktop and an
 * accessible drawer on mobile (overlay, Escape, focus trap, close on navigate).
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
          className={item.current ? "nav-item active" : "nav-item"}
          href={item.href}
          aria-current={item.current ? "page" : undefined}
          title={item.label}
        >
          <Icon size={20} aria-hidden="true" />
          <span className="nav-label">{item.label}</span>
        </Link>
      );
    });
  }

  function renderFooter() {
    return (
      <div className="sidebar-footer">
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
    <div className="app-shell" data-collapsed={collapsed || undefined}>
      <aside className="sidebar" aria-label="Navegación principal">
        <div className="sidebar-header">
          <span className="brand">
            <span className="nav-label">{messages.brand.name}</span>
          </span>
          <button
            className="sidebar-toggle"
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? messages.nav.expand : messages.nav.collapse}
            aria-expanded={!collapsed}
            title={collapsed ? messages.nav.expand : messages.nav.collapse}
          >
            {collapsed ? <ChevronsRight size={20} aria-hidden="true" /> : <ChevronsLeft size={20} aria-hidden="true" />}
          </button>
        </div>
        <nav>{renderNavItems(mainNav)}</nav>
        {renderFooter()}
      </aside>

      <div className="mobile-menu">
        <button type="button" onClick={() => setMobileOpen(true)} aria-label={messages.nav.menu} aria-expanded={mobileOpen}>
          <Menu size={22} aria-hidden="true" />
        </button>
        <span className="brand">{messages.brand.name}</span>
      </div>

      {mobileOpen && (
        <>
          <button className="drawer-overlay" type="button" aria-label={messages.nav.close} onClick={() => setMobileOpen(false)} />
          <aside ref={drawerRef} className="mobile-drawer" aria-label="Navegación principal" onKeyDown={handleDrawerKeyDown}>
            <div className="sidebar-header">
              <span className="brand">{messages.brand.name}</span>
              <button ref={closeButtonRef} className="sidebar-toggle" type="button" onClick={() => setMobileOpen(false)} aria-label={messages.nav.close}>
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <nav>{renderNavItems(mainNav)}</nav>
            {renderFooter()}
          </aside>
        </>
      )}

      <main className="main-content">{children}</main>
    </div>
  );
}
