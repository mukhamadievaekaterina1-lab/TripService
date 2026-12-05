import { ActionTile } from "@/components/action-tile";
import { AppShell } from "@/components/app-shell";
import { BankCard } from "@/components/bank-card";
import {
  DepositIcon,
  HistoryIcon,
  QrIcon,
  RefundIcon,
  ServiceIcon,
  UserIcon,
  WalletIcon,
} from "@/components/icons";
import {
  formatDate,
  formatMoney,
  remainingCents,
} from "@/lib/trip-account/calc";
import { mockTripAccount } from "@/lib/trip-account/mock";

export default function AccountPage() {
  const account = mockTripAccount;

  return (
    <AppShell title="Счёт поездки">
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

      <section aria-label="Действия со счётом" className="grid grid-cols-3 gap-3">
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

      <p className="text-caption text-secondary">
        К оплате за номер {account.room.number}:{" "}
        <span className="font-semibold text-ink">
          {formatMoney(remainingCents(account))}
        </span>{" "}
        до {formatDate(account.dueDate)}.
      </p>
    </AppShell>
  );
}
