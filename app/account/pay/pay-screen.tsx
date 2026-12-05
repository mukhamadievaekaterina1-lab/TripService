import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { BankCard } from "@/components/bank-card";
import { ScreenNotice, ScreenSkeleton } from "@/components/screen-states";
import { AlertIcon, BedIcon, CheckIcon } from "@/components/icons";
import type { PayScreenState } from "@/lib/screen-state";
import {
  canPayFromBalance,
  formatDate,
  formatMoney,
  primaryActionLabel,
  remainingCents,
  shortfallCents,
} from "@/lib/trip-account/calc";
import { mockTripAccount } from "@/lib/trip-account/mock";

export interface PayScreenProps {
  state?: PayScreenState;
}

export function PayScreen({ state = "form" }: PayScreenProps) {
  const account = mockTripAccount;
  const remaining = remainingCents(account);
  const shortfall = shortfallCents(account);
  const canPay = canPayFromBalance(account);

  return (
    <AppShell title="Оплата остатка" backHref="/account">
      {state === "loading" ? <ScreenSkeleton blocks={2} /> : null}

      {state === "error" ? (
        <ScreenNotice
          tone="danger"
          icon={<AlertIcon className="size-6" />}
          title="Платёж не прошёл"
          description="Банк отклонил операцию, деньги остались на счету поездки. Пополните счёт или повторите оплату."
          actionLabel="Пополнить счёт"
          actionHref="/account"
        />
      ) : null}

      {state === "success" ? (
        <ScreenNotice
          icon={<CheckIcon className="size-6" />}
          title="Оплата прошла"
          description={`${formatMoney(remaining)} списаны со счёта поездки. Покажите штрих-код на стойке.`}
          actionLabel="Открыть бронирование"
          actionHref="/booking?paid=1"
        />
      ) : null}

      {state === "form" ? (
        <div className="flex flex-col gap-5 md:grid md:grid-cols-2 md:items-start md:gap-6">
          <BankCard
            card={account.card}
            balanceCents={account.balanceCents}
            compact
          />

          <div className="flex flex-col gap-5">
            <section
              aria-labelledby="pay-title"
              className="rounded-card border border-line bg-surface p-5 shadow-card md:p-6"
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
              Демо-режим: платёж не выполняется, после нажатия откроется бронирование
              с отметкой об оплате.
            </p>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
