import { formatMoney } from "@/lib/trip-account/calc";
import type { CardInfo } from "@/lib/trip-account/types";
import { cn } from "@/lib/utils";

export interface BankCardProps {
  card: CardInfo;
  balanceCents: number;
  compact?: boolean;
}

export function BankCard({ card, balanceCents, compact = false }: BankCardProps) {
  return (
    <article
      className={cn(
        "relative overflow-hidden rounded-card bg-primary p-5 text-on-primary shadow-card",
        compact ? "min-h-40" : "min-h-52",
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full bg-white/15"
      />
      {compact ? null : (
        <p className="text-caption uppercase tracking-[0.18em] opacity-90">
          {card.holder}
        </p>
      )}
      <p className={cn("font-semibold", compact ? "text-body" : "mt-6 text-body")}>
        KeyIn Trip Account
      </p>
      <p className="mt-3 text-caption tracking-[0.2em] opacity-95">
        {card.first4} •••• •••• {card.last4}
      </p>
      <p className="mt-3 text-display font-semibold leading-none">
        {formatMoney(balanceCents)}
      </p>
      {compact ? null : (
        <p className="absolute bottom-4 right-5 text-title font-semibold italic">
          VISA
        </p>
      )}
    </article>
  );
}
