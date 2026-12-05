import { ActionTile } from "@/components/action-tile";
import { AppShell } from "@/components/app-shell";
import { BankCard } from "@/components/bank-card";
import { ScreenNotice, ScreenSkeleton } from "@/components/screen-states";
import {
  AlertIcon,
  DepositIcon,
  HistoryIcon,
  InboxIcon,
  QrIcon,
  RefundIcon,
  ServiceIcon,
  UserIcon,
  WalletIcon,
} from "@/components/icons";
import type { ScreenState } from "@/lib/screen-state";
import {
  formatDate,
  formatMoney,
  remainingCents,
} from "@/lib/trip-account/calc";
import { mockTripAccount } from "@/lib/trip-account/mock";

export interface AccountScreenProps {
  state?: ScreenState;
}

export function AccountScreen({ state = "success" }: AccountScreenProps) {
  const account = mockTripAccount;

  return (
    <AppShell title="Счёт поездки">
      {state === "loading" ? <ScreenSkeleton blocks={2} /> : null}

      {state === "empty" ? (
        <ScreenNotice
          icon={<InboxIcon className="size-6" />}
          title="Счёт поездки пуст"
          description="Счёт появится после заселения. Пока можно посмотреть бронирование."
          actionLabel="Открыть бронирование"
          actionHref="/booking"
        />
      ) : null}

      {state === "error" ? (
        <ScreenNotice
          tone="danger"
          icon={<AlertIcon className="size-6" />}
          title="Не удалось загрузить счёт"
          description="Данные не пришли. Проверьте подключение и попробуйте ещё раз."
          actionLabel="Повторить"
          actionHref="/account"
        />
      ) : null}

      {state === "success" ? (
        <>
          <div className="flex flex-col gap-5 md:grid md:grid-cols-2 md:items-start md:gap-6">
            <div className="flex flex-col gap-5">
              <section className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-14 shrink-0 items-center justify-center rounded-card bg-muted text-primary"
                >
                  <UserIcon className="size-7" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-body font-semibold">{account.guest.name}</p>
                  <p className="text-caption text-secondary">
                    ID {account.guest.publicId} · {account.hotel.name}
                  </p>
                </div>
              </section>

              <BankCard card={account.card} balanceCents={account.balanceCents} />

              <p className="text-caption text-secondary">
                К оплате за номер {account.room.number}:{" "}
                <span className="font-semibold text-ink">
                  {formatMoney(remainingCents(account))}
                </span>{" "}
                до {formatDate(account.dueDate)}.
              </p>
            </div>

            <section
              aria-label="Действия со счётом"
              className="grid grid-cols-3 gap-3 md:grid-cols-2 md:gap-4"
            >
              <ActionTile
                compact
                href="/account/pay"
                label="Оплата остатка"
                icon={<WalletIcon className="size-5" />}
                accent
              />
              <ActionTile
                compact
                label="Возврат средств"
                icon={<RefundIcon className="size-5" />}
              />
              <ActionTile
                compact
                label="Положить на счёт"
                icon={<DepositIcon className="size-5" />}
              />
              <ActionTile
                compact
                label="Оплатить услугу"
                icon={<ServiceIcon className="size-5" />}
              />
              <ActionTile
                compact
                label="История операций"
                icon={<HistoryIcon className="size-5" />}
              />
              <ActionTile
                compact
                label="QR код на оплату"
                icon={<QrIcon className="size-5" />}
              />
            </section>
          </div>
        </>
      ) : null}
    </AppShell>
  );
}
