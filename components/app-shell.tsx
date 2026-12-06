import Link from "next/link";
import type { ReactNode } from "react";
import { BellIcon, ChevronRightIcon } from "@/components/icons";

export interface AppShellProps {
  title: string;
  backHref?: string;
  actions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function AppShell({
  title,
  backHref,
  actions,
  children,
  footer,
}: AppShellProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-app flex-col gap-5 px-5 pb-10 pt-6 md:max-w-2xl md:gap-6 md:px-8 md:pb-14 md:pt-8 xl:max-w-4xl">
      <header className="flex items-center gap-3">
        {backHref ? (
          <Link
            href={backHref}
            aria-label="Назад"
            className="flex size-10 items-center justify-center rounded-pill bg-surface text-primary shadow-card"
          >
            <ChevronRightIcon className="size-5 rotate-180" />
          </Link>
        ) : (
          <span aria-hidden="true" className="size-10" />
        )}
        <p className="flex-1 text-center text-caption uppercase tracking-title text-secondary">
          {title}
        </p>
        {actions ?? (
          <button
            type="button"
            aria-label="Уведомления"
            className="flex size-10 items-center justify-center rounded-pill bg-surface text-secondary shadow-card"
          >
            <BellIcon className="size-5" />
          </button>
        )}
      </header>

      {children}

      {footer}
    </main>
  );
}
