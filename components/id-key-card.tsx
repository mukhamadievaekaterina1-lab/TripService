import { ChevronRightIcon, KeyIcon } from "@/components/icons";

export interface IdKeyCardProps {
  guestName: string;
  publicId: string;
}

export function IdKeyCard({ guestName, publicId }: IdKeyCardProps) {
  return (
    <article className="flex items-center gap-3 rounded-pill border border-line bg-surface/85 p-2 pr-4 shadow-card">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-pill bg-surface text-primary shadow-card">
        <KeyIcon className="size-7" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-caption text-secondary">
          {guestName}, ID {publicId}
        </p>
        <p className="text-lead font-semibold leading-tight">Ваш ID Ключ</p>
      </div>
      <ChevronRightIcon className="size-5 shrink-0 text-secondary" />
    </article>
  );
}
