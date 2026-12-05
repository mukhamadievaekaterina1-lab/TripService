import { ActionTile } from "@/components/action-tile";
import { IdKeyCard } from "@/components/id-key-card";
import { ScreenNotice, ScreenSkeleton } from "@/components/screen-states";
import { TripAccountCard } from "@/components/trip-account-card";
import {
  AlertIcon,
  BellIcon,
  DoorIcon,
  InboxIcon,
  ReceiptIcon,
  SearchIcon,
  WifiIcon,
} from "@/components/icons";
import type { ScreenState } from "@/lib/screen-state";
import { mockTripAccount } from "@/lib/trip-account/mock";

export interface HomeScreenProps {
  state?: ScreenState;
}

export function HomeScreen({ state = "success" }: HomeScreenProps) {
  return (
    <main className="app-shell mx-auto flex min-h-dvh w-full max-w-app flex-col gap-6 px-5 pb-10 pt-6 md:max-w-2xl md:gap-8 md:px-8 md:pb-14 md:pt-8 xl:max-w-4xl">
      <header className="flex items-center gap-2">
        <span aria-hidden="true" className="size-10" />
        <div className="flex flex-1 justify-center">
          <span className="rounded-pill border border-line bg-surface/60 px-4 py-1 text-caption tracking-brand text-secondary">
            KEYIN
          </span>
        </div>
        <button
          type="button"
          aria-label="Уведомления"
          className="flex size-10 items-center justify-center rounded-pill bg-surface text-secondary shadow-card"
        >
          <BellIcon className="size-5" />
        </button>
      </header>

      {state === "loading" ? <ScreenSkeleton /> : null}

      {state === "empty" ? (
        <ScreenNotice
          icon={<InboxIcon className="size-6" />}
          title="Нет активной поездки"
          description="Когда номер будет забронирован, здесь появятся ID-ключ и счёт поездки."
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
          actionHref="/"
        />
      ) : null}

      {state === "success" ? (
        <>
          <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:items-start md:gap-8">
            <div className="flex flex-col gap-6">
              <p className="text-body text-secondary">
                Счёт поездки — остаток за номер можно оплатить в пару касаний.
              </p>

              <IdKeyCard
                guestName={mockTripAccount.guest.name}
                publicId={mockTripAccount.guest.publicId}
              />

              <TripAccountCard account={mockTripAccount} />
            </div>

            <section
              aria-label="Быстрые действия"
              className="grid grid-cols-2 gap-6 md:gap-5"
            >
              <ActionTile label="Открыть номер" icon={<DoorIcon className="size-5" />} />
              <ActionTile label="Зайти в сеть" icon={<WifiIcon className="size-5" />} />
              <ActionTile label="Найти номер" icon={<SearchIcon className="size-5" />} />
              <ActionTile
                label="Счет поездки"
                icon={<ReceiptIcon className="size-5" />}
                href="/account"
                accent
              />
            </section>
          </div>

          <p className="text-caption text-secondary">
            Демо-данные: бронирование и счёт вымышленные, оплата не выполняется.
          </p>
        </>
      ) : null}
    </main>
  );
}
