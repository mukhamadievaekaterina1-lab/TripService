import {
  formatDate,
  formatMoney,
  primaryActionLabel,
  remainingCents,
  shortfallCents,
} from "@/lib/trip-account/calc";
import type { TripAccount } from "@/lib/trip-account/types";

export interface TripAccountCardProps {
  account: TripAccount;
}

export function TripAccountCard({ account }: TripAccountCardProps) {
  const remaining = remainingCents(account);
  const shortfall = shortfallCents(account);

  return (
    <section
      id="trip-account"
      aria-labelledby="trip-account-title"
      className="rounded-card border border-line bg-surface p-5 shadow-card"
    >
      <p className="text-caption text-secondary">Счёт поездки</p>
      <h2 id="trip-account-title" className="mt-1 text-title font-semibold">
        {account.hotel.name}, номер {account.room.number}
      </h2>
      <p className="mt-1 text-caption text-secondary">
        {account.room.type} · {formatDate(account.stay.checkIn)} —{" "}
        {formatDate(account.stay.checkOut)}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-control bg-canvas p-3">
          <dt className="text-caption text-secondary">К оплате</dt>
          <dd className="text-title font-semibold">{formatMoney(remaining)}</dd>
        </div>
        <div className="rounded-control bg-canvas p-3">
          <dt className="text-caption text-secondary">На счету</dt>
          <dd className="text-title font-semibold">
            {formatMoney(account.balanceCents)}
          </dd>
        </div>
      </dl>

      <p className="mt-3 text-caption text-secondary">
        Оплатить до {formatDate(account.dueDate)}
      </p>
      {shortfall > 0 ? (
        <p className="mt-1 text-caption text-danger">
          Не хватает {formatMoney(shortfall)}
        </p>
      ) : null}

      <button
        type="button"
        className="mt-4 w-full rounded-control bg-primary px-4 py-3 text-body font-semibold text-on-primary transition-colors hover:bg-primary-hover"
      >
        {primaryActionLabel(account)}
      </button>
    </section>
  );
}
