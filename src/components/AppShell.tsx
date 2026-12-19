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

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col bg-rail-bg text-rail-foreground">
      <div className="flex items-center gap-3 border-b border-rail-border px-4 py-3.5">
        <BrandMark className="size-7 shrink-0 text-accent" />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold tracking-tight text-rail-foreground">
            {PROJECT_INFO.name}
          </p>
          <p className="truncate text-xs text-rail-muted">
            {PROJECT_INFO.problemStatement}
          </p>
        </div>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2.5 text-xs font-medium text-rail-muted">
          Workspace
        </p>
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
                  className="rail-link flex h-9 items-center gap-2.5 rounded-lg border-s-2 border-transparent px-2.5 text-sm text-rail-muted transition-colors duration-150 hover:bg-rail-surface hover:text-rail-foreground"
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

      <div className="border-t border-rail-border p-3.5">
        <div className="rounded-lg border border-rail-border bg-rail-surface p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-rail-foreground">
              {PROJECT_INFO.subjectCode} · Problem {PROJECT_INFO.problemNumber}
            </span>
            <a
              href="/health"
              className="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 font-mono text-[11px] text-emerald-300 transition-colors hover:bg-rail-surface-active"
            >
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-emerald-400"
              />
              <span>/health</span>
            </a>
          </div>
          <dl className="mt-2 space-y-1 text-rail-muted">
            <div className="flex justify-between gap-2">
              <dt>Student</dt>
              <dd className="truncate text-rail-foreground">
                {PROJECT_INFO.student}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Roll no</dt>
              <dd className="font-mono tabular-nums text-rail-foreground">
                {PROJECT_INFO.rollNumber}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const sidebarFallback = (
    <div className="p-4 text-xs text-rail-muted">Loading navigation...</div>
  );

  const openDrawer = () => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) return;
    dialog.close();
    setDrawerOpen(false);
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

  return (
    <div className="min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[15rem_1fr]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-accent-foreground"
      >
        Skip to main content
      </a>

      {/* Desktop persistent navy rail */}
      <aside className="hidden border-e border-border-subtle bg-rail-bg lg:sticky lg:top-0 lg:block lg:h-dvh">
        <Suspense fallback={sidebarFallback}>
          <SidebarContent />
        </Suspense>
      </aside>

      {/* Mobile navigation drawer using native modal dialog */}
      <dialog
        ref={dialogRef}
        id="mobile-nav-drawer"
        aria-label="CloudWise navigation menu"
        className="nav-drawer"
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
          <Suspense fallback={sidebarFallback}>
            <SidebarContent onNavigate={closeDrawer} />
          </Suspense>
        </div>
      </dialog>

      {/* Main fluid workspace */}
      <div className="flex min-h-dvh min-w-0 flex-col">
        {/* Mobile sticky top header */}
        <header className="app-topbar sticky top-0 z-20 flex h-13 items-center justify-between gap-3 border-b border-rail-border bg-rail-bg px-4 text-rail-foreground lg:hidden">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="size-7 shrink-0 text-accent" />
            <span className="truncate text-sm font-semibold tracking-tight text-rail-foreground">
              {PROJECT_INFO.name}
            </span>
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-rail-border bg-rail-surface px-3 py-1.5 text-sm font-medium text-rail-foreground hover:bg-rail-surface-active"
          >
            <MenuIcon className="size-4" />
            <span>Menu</span>
          </button>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full min-w-0 max-w-[1360px] flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-7"
        >
          {children}
        </main>

        <footer className="app-footer mt-auto border-t border-border-subtle bg-surface px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1360px] flex-col gap-2 text-xs text-foreground-muted sm:flex-row sm:items-center sm:justify-between">
            <p>
              <span className="font-medium text-foreground">
                {PROJECT_INFO.name}
              </span>{" "}
              · {PROJECT_INFO.subject} · {PROJECT_INFO.student} (
              <span className="font-mono tabular-nums">
                {PROJECT_INFO.rollNumber}
              </span>
              )
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <span>{PROJECT_INFO.problemStatement}</span>
              <a
                href="/health"
                className="font-mono font-medium text-accent underline decoration-accent/40 underline-offset-2 hover:text-accent-hover"
              >
                GET /health
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
