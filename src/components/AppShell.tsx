"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { NAV_ITEMS, PROJECT_INFO } from "@/config/cloudwise";
import {
  ActivityIcon,
  BookOpenIcon,
  BrandMark,
  CalculatorIcon,
  CloseIcon,
  DashboardIcon,
  DatabaseIcon,
  MenuIcon,
} from "./Icons";

function getNavIcon(id: string) {
  switch (id) {
    case "dashboard":
      return DashboardIcon;
    case "advisor":
      return CalculatorIcon;
    case "simulator":
      return ActivityIcon;
    case "scenarios":
      return DatabaseIcon;
    case "how-we-decide":
      return BookOpenIcon;
    default:
      return DashboardIcon;
  }
}

function DesktopNavLinks() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="hidden min-w-0 items-center gap-0.5 md:flex lg:gap-1"
    >
      {NAV_ITEMS.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors lg:px-3 lg:py-2 lg:text-sm ${
              isActive
                ? "bg-rail-surface-active text-rail-foreground ring-1 ring-inset ring-white/15"
                : "text-rail-muted hover:bg-rail-surface hover:text-rail-foreground"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function MobileDrawerNav({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-rail-bg text-rail-foreground">
      <div className="flex items-center gap-2.5 border-b border-rail-border px-4 py-3.5">
        <BrandMark className="size-7 shrink-0 text-accent" />
        <span className="truncate text-[15px] font-semibold tracking-tight text-rail-foreground">
          {PROJECT_INFO.name}
        </span>
      </div>

      <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = getNavIcon(item.id);
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={onNavigate}
                  className="rail-link flex min-h-11 items-center gap-2.5 rounded-lg border-s-2 border-transparent px-3 text-sm text-rail-muted transition-colors duration-150 hover:bg-rail-surface hover:text-rail-foreground"
                >
                  <span className="inline-flex w-4 shrink-0 items-center justify-center">
                    <Icon className="size-4" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-rail-border p-4">
        <Link
          href="/advisor"
          onClick={onNavigate}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
        >
          <CalculatorIcon className="size-4" />
          <span>New Estimate</span>
        </Link>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const openDrawer = () => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      setDrawerOpen(true);
    }
  };

  const closeDrawer = () => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
      setDrawerOpen(false);
    }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => setDrawerOpen(false);
    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target === dialog) {
        dialog.close();
      }
    };

    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("click", handleBackdropClick);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("click", handleBackdropClick);
    };
  }, []);

  const navFallback = (
    <div className="hidden items-center gap-2 md:flex" aria-hidden="true">
      {NAV_ITEMS.map((item) => (
        <span
          key={item.id}
          className="rounded-lg px-2.5 py-2 text-xs text-rail-muted lg:px-3 lg:text-sm"
        >
          {item.label}
        </span>
      ))}
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-accent-foreground"
      >
        Skip to main content
      </a>

      {/* Sticky Top Horizontal Navigation Bar */}
      <header className="app-topbar sticky top-0 z-30 border-b border-rail-border bg-rail-bg text-rail-foreground">
        <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-2 px-4 sm:px-5 lg:gap-4 lg:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-md py-1"
          >
            <BrandMark className="size-6 shrink-0 text-accent lg:size-7" />
            <span className="text-sm font-semibold tracking-tight text-rail-foreground lg:text-[15px]">
              {PROJECT_INFO.name}
            </span>
          </Link>

          <Suspense fallback={navFallback}>
            <DesktopNavLinks />
          </Suspense>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/advisor"
              className="hidden min-h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg bg-accent px-2.5 py-1.5 text-[11px] font-medium text-accent-foreground transition-colors hover:bg-accent-hover md:inline-flex lg:px-3.5 lg:text-sm"
            >
              <span>New Estimate</span>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-rail-border bg-rail-surface px-3 py-1.5 text-sm font-medium text-rail-foreground hover:bg-rail-surface-active md:hidden"
            >
              <MenuIcon className="size-4" />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <dialog
        ref={dialogRef}
        id="mobile-nav-drawer"
        aria-label="CloudWise navigation menu"
        className="nav-drawer md:hidden"
      >
        <div className="relative h-full">
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close navigation menu"
            className="absolute top-2.5 right-3 inline-flex size-11 items-center justify-center rounded-lg border border-rail-border text-rail-foreground hover:bg-rail-surface-active"
          >
            <CloseIcon className="size-4" />
          </button>
          <Suspense fallback={null}>
            <MobileDrawerNav onNavigate={closeDrawer} />
          </Suspense>
        </div>
      </dialog>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full min-w-0 max-w-[1360px] flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8"
      >
        {children}
      </main>

      <footer className="app-footer mt-auto border-t border-border-subtle bg-surface px-4 py-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1360px] text-xs text-foreground-muted">
          © 2026 CloudWise
        </div>
      </footer>
    </div>
  );
}
