import Link from "next/link";
import type { ReactNode } from "react";
import { BellIcon, ChevronRightIcon } from "@/components/icons";

export interface AppShellProps {
  title: string;
  backHref?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AppShell({
  title,
  backHref,
  children,
  footer,
}: AppShellProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[402px] flex-col gap-5 px-5 pb-10 pt-6">
      <header className="grid grid-cols-[auto_1fr_auto] items-center gap-3">
        {backHref ? (
          <Link
            href={backHref}
            aria-label="Назад"
            className="flex size-10 items-center justify-center rounded-full bg-surface text-primary shadow-card"
          >
            <ChevronRightIcon className="size-5 rotate-180" />
          </Link>
        ) : (
          <span aria-hidden="true" className="size-10" />
        )}
        <p className="text-center text-caption uppercase tracking-[0.3em] text-secondary">
          {title}
        </p>
        <button
          type="button"
          aria-label="Уведомления"
          className="flex size-10 items-center justify-center justify-self-end rounded-full bg-surface text-secondary shadow-card"
        >
          <BellIcon className="size-5" />
        </button>
      </header>

      {children}

      {footer}
    </main>
  );
}
