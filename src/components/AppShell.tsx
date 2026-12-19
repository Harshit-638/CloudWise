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

function SidebarContent({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-border-subtle px-5 py-4">
        <BrandMark className="size-9 shrink-0 text-accent" />
        <div className="min-w-0">
          <p className="truncate text-base font-bold tracking-tight text-foreground">
            {PROJECT_INFO.name}
          </p>
          <p className="truncate text-xs text-foreground-muted">
            {PROJECT_INFO.problemStatement}
          </p>
        </div>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-foreground-muted">
          Navigation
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
                  className="nav-link group flex items-center justify-between gap-2 rounded-lg border-s-3 border-transparent px-3 py-2.5 text-sm text-foreground-muted transition-colors hover:bg-surface-muted hover:text-foreground"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.stageLabel && !isActive ? (
                    <span className="shrink-0 rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-foreground-muted">
                      {item.stageLabel}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-border-subtle p-4">
        <div className="card-surface rounded-lg border border-border-subtle bg-surface-muted p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-foreground">
              {PROJECT_INFO.subjectCode} · Problem {PROJECT_INFO.problemNumber}
            </span>
            <Link
              href="/health"
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-medium text-teal underline decoration-teal/40 underline-offset-2 hover:bg-teal-soft"
            >
              /health
            </Link>
          </div>
          <dl className="mt-2 space-y-1 text-foreground-muted">
            <div className="flex justify-between gap-2">
              <dt>Student</dt>
              <dd className="truncate font-medium text-foreground">
                {PROJECT_INFO.student}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Roll No</dt>
              <dd className="font-mono text-foreground">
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
    <div className="p-5 text-xs text-foreground-muted">Loading menu…</div>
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
    <div className="min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[17.5rem_1fr]">
      {/* Desktop persistent sidebar */}
      <aside className="hidden border-e border-border-subtle bg-surface lg:sticky lg:top-0 lg:block lg:h-dvh">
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
            className="absolute top-3.5 right-3 inline-flex size-9 items-center justify-center rounded-lg border border-border text-foreground hover:bg-surface-muted"
          >
            <CloseIcon className="size-4" />
          </button>
          <Suspense fallback={sidebarFallback}>
            <SidebarContent onNavigate={closeDrawer} />
          </Suspense>
        </div>
      </dialog>

      {/* Main content area */}
      <div className="flex min-w-0 flex-col">
        {/* Mobile sticky top header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border-subtle bg-surface px-4 py-3 lg:hidden">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="size-8 shrink-0 text-accent" />
            <div className="min-w-0">
              <span className="block truncate text-base font-bold tracking-tight text-foreground">
                {PROJECT_INFO.name}
              </span>
              <span className="block truncate text-[11px] text-foreground-muted">
                {PROJECT_INFO.problemStatement}
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-muted"
          >
            <MenuIcon className="size-4" />
            <span>Menu</span>
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        <footer className="border-t border-border-subtle bg-surface px-4 py-4 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 text-xs text-foreground-muted sm:flex-row sm:items-center sm:justify-between">
            <p>
              <strong className="font-semibold text-foreground">
                {PROJECT_INFO.name}
              </strong>{" "}
              · {PROJECT_INFO.subject} · {PROJECT_INFO.student} (
              <span className="font-mono">{PROJECT_INFO.rollNumber}</span>)
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <span>{PROJECT_INFO.problemStatement}</span>
              <Link
                href="/health"
                className="font-mono font-medium text-accent underline underline-offset-2 hover:text-accent-hover"
              >
                GET /health
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
