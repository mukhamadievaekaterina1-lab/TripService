import { formatMoney } from "@/lib/trip-account/calc";
import type { TripAccount } from "@/lib/trip-account/types";

export interface TripAccountCardProps {
  account: TripAccount;
}

export function TripAccountCard({ account }: TripAccountCardProps) {
  const paidPercent = Math.round(
    (account.paidCents / account.totalDueCents) * 100,
  );

  return (
    <section
      id="trip-account"
      aria-labelledby="trip-account-title"
      className="rounded-card border border-line bg-surface p-5 shadow-card"
    >
      <p className="text-caption text-secondary">
        {account.hotel.name} · номер {account.room.number}
      </p>
      <h2 id="trip-account-title" className="mt-2 text-caption text-secondary">
        Доступно на счету поездки
      </h2>
      <p className="text-display font-semibold leading-none">
        {formatMoney(account.balanceCents)}
      </p>

      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Оплачено от суммы брони"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={paidPercent}
      >
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${paidPercent}%` }}
        />
      </div>
      <p className="mt-2 text-caption text-secondary">
        Оплачено {formatMoney(account.paidCents)} из{" "}
        {formatMoney(account.totalDueCents)}
      </p>

      <button
        type="button"
        className="mt-4 w-full rounded-control bg-primary px-4 py-3 text-body font-semibold text-on-primary transition-colors hover:bg-primary-hover"
      >
        Оплатить
      </button>
    </section>
  );
}
