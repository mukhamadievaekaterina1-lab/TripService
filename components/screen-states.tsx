import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ScreenSkeletonProps {
  blocks?: number;
}

// Скелетон загрузки: те же радиусы, рамки и тень, что у настоящих карточек.
export function ScreenSkeleton({ blocks = 3 }: ScreenSkeletonProps) {
  return (
    <div role="status" aria-live="polite" className="flex w-full flex-col gap-4 md:mx-auto md:max-w-xl">
      <span className="sr-only">Загрузка данных</span>
      {Array.from({ length: blocks }, (_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-card border border-line bg-surface p-5 shadow-card md:p-6"
        >
          <div className="h-4 w-24 rounded-pill bg-muted" />
          <div className="mt-3 h-8 w-2/3 rounded-control bg-muted" />
          <div className="mt-4 h-4 w-full rounded-pill bg-muted" />
          <div className="mt-2 h-4 w-4/5 rounded-pill bg-muted" />
        </div>
      ))}
    </div>
  );
}

export interface ScreenNoticeProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
  tone?: "primary" | "danger";
}

// Пустота и ошибка всегда заканчиваются конкретным действием — ссылкой.
export function ScreenNotice({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
  tone = "primary",
}: ScreenNoticeProps) {
  return (
    <section className="w-full rounded-card border border-line bg-surface p-6 text-center shadow-card md:mx-auto md:max-w-xl md:p-8">
      <span
        aria-hidden="true"
        className={cn(
          "mx-auto flex size-12 items-center justify-center rounded-pill",
          tone === "danger" ? "bg-canvas text-danger" : "bg-muted text-primary",
        )}
      >
        {icon}
      </span>
      <h2 className="mt-4 text-title font-semibold">{title}</h2>
      <p className="mt-2 text-body text-secondary">{description}</p>
      <Link
        href={actionHref}
        className="mt-5 inline-flex w-full items-center justify-center rounded-control bg-primary px-4 py-3 text-body font-semibold text-on-primary transition-colors hover:bg-primary-hover"
      >
        {actionLabel}
      </Link>
    </section>
  );
}
