import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { BankCard } from "@/components/bank-card";
import { BedIcon } from "@/components/icons";
import {
  canPayFromBalance,
  formatDate,
  formatMoney,
  primaryActionLabel,
  remainingCents,
  shortfallCents,
} from "@/lib/trip-account/calc";
import { mockTripAccount } from "@/lib/trip-account/mock";

export default function PayPage() {
  const account = mockTripAccount;
  const remaining = remainingCents(account);
  const shortfall = shortfallCents(account);
  const canPay = canPayFromBalance(account);

  return (
    <AppShell title="Оплата остатка" backHref="/account">
      <BankCard
        card={account.card}
        balanceCents={account.balanceCents}
        compact
      />

      <section
        aria-labelledby="pay-title"
        className="rounded-card border border-line bg-surface p-5 shadow-card"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 id="pay-title" className="text-display font-semibold leading-none">
              {formatMoney(remaining)}
            </h1>
            <p className="mt-1 text-caption text-secondary">сумма к оплате</p>
          </div>
          <div className="text-right">
            <p className="text-body font-semibold">{formatDate(account.dueDate)}</p>
            <p className="text-caption text-secondary">оплатить до</p>
          </div>
        </div>

        <p className="mt-4 flex items-center gap-2 text-caption text-secondary">
          <BedIcon className="size-4 text-primary" />
          {account.hotel.name}, номер {account.room.number} · {account.room.type}
        </p>

        {canPay ? null : (
          <p className="mt-2 text-caption text-danger">
            Не хватает {formatMoney(shortfall)} — пополните счёт и вернитесь к
            оплате.
          </p>
        )}

        <Link
          href="/booking?paid=1"
          className="mt-5 flex w-full items-center justify-center rounded-control bg-primary px-4 py-3 text-body font-semibold text-on-primary transition-colors hover:bg-primary-hover"
        >
          {primaryActionLabel(account)}
        </Link>
      </section>

      <p className="text-caption text-secondary">
        Демо-режим: платёж не выполняется, после нажатия откроется бронирование с
        отметкой об оплате.
      </p>
    </AppShell>
  );
}
