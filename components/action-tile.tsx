import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ActionTileProps {
  label: string;
  icon: ReactNode;
  accent?: boolean;
}

export function ActionTile({ label, icon, accent = false }: ActionTileProps) {
  return (
    <button
      type="button"
      className={cn(
        "flex min-h-40 flex-col justify-between rounded-card border p-4 text-left shadow-card transition-colors",
        accent
          ? "border-primary bg-primary text-on-primary hover:bg-primary-hover"
          : "border-line bg-surface/80 text-ink hover:bg-surface",
      )}
    >
      <span
        className={cn(
          "flex size-9 items-center justify-center rounded-full",
          accent ? "bg-on-primary/20" : "bg-canvas text-primary",
        )}
      >
        {icon}
      </span>
      <span className="text-body leading-snug">{label}</span>
    </button>
  );
}
