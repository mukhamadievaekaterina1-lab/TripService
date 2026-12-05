import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ActionTileProps {
  label: string;
  icon: ReactNode;
  accent?: boolean;
  compact?: boolean;
  href?: string;
}

export function ActionTile({
  label,
  icon,
  accent = false,
  compact = false,
  href,
}: ActionTileProps) {
  const className = cn(
    "flex flex-col justify-between rounded-card border p-4 text-left shadow-card transition-colors",
    compact ? "min-h-28 gap-4" : "min-h-40",
    accent
      ? "border-primary bg-primary text-on-primary hover:bg-primary-hover"
      : "border-line bg-surface/80 text-ink hover:bg-surface",
  );

  const content = (
    <>
      <span
        className={cn(
          "flex items-center justify-center rounded-pill",
          compact ? "size-8" : "size-9",
          accent ? "bg-on-primary/20" : "bg-canvas text-primary",
        )}
      >
        {icon}
      </span>
      <span className={cn("leading-snug", compact ? "text-caption" : "text-body")}>
        {label}
      </span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className={className}>
      {content}
    </button>
  );
}
