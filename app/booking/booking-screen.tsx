import { AppShell } from "@/components/app-shell";
import { Barcode } from "@/components/barcode";
import { ScreenNotice, ScreenSkeleton } from "@/components/screen-states";
import {
  AlertIcon,
  BedIcon,
  CalendarIcon,
  ChatIcon,
  GuestsIcon,
  MapPinIcon,
  SearchIcon,
  StarIcon,
  UserIcon,
} from "@/components/icons";
import type { ScreenState } from "@/lib/screen-state";
import {
  formatDate,
  formatMoney,
  remainingCents,
} from "@/lib/trip-account/calc";
import { mockTripAccount } from "@/lib/trip-account/mock";

export interface BookingScreenProps {
  paid?: boolean;
  state?: ScreenState;
}

export function BookingScreen({
  paid = false,
  state = "success",
}: BookingScreenProps) {
  const account = mockTripAccount;
  const guestLabel = `${account.guests} гостя (${account.rooms} комната)`;
  const retryHref = paid ? "/booking?paid=1" : "/booking";

  return (
    <AppShell title="Бронирование" backHref="/account">
      {state === "loading" ? <ScreenSkeleton blocks={3} /> : null}

      {state === "empty" ? (
        <ScreenNotice
          icon={<SearchIcon className="size-6" />}
          title="Бронирование не найдено"
          description="По этому адресу брони нет. Проверьте ссылку из письма или вернитесь на главную."
          actionLabel="Вернуться на главную"
          actionHref="/"
        />
      ) : null}

      {state === "error" ? (
        <ScreenNotice
          tone="danger"
          icon={<AlertIcon className="size-6" />}
          title="Не удалось загрузить бронирование"
          description="Данные не пришли. Проверьте подключение и попробуйте ещё раз."
          actionLabel="Повторить"
          actionHref={retryHref}
        />
      ) : null}

      {state === "success" ? (
        <div className="flex flex-col gap-5 md:grid md:grid-cols-2 md:items-start md:gap-6">
          <div className="flex flex-col gap-5">
            <section
              aria-labelledby="hotel-title"
              className="rounded-card border border-line bg-surface/85 p-5 shadow-card md:p-6"
            >
              <h1 id="hotel-title" className="text-title font-semibold">
                {account.hotel.name}
              </h1>
              <p className="text-caption text-secondary">{account.hotel.address}</p>

              <p className="mt-5 text-caption uppercase tracking-label text-secondary">
                Номер
              </p>
              <p className="text-display font-semibold leading-none">
                {account.room.number}
              </p>

              <p className="mt-5 text-caption uppercase tracking-label text-secondary">
                Администратор отеля
              </p>
              <div className="mt-2 flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-muted text-primary">
                  <UserIcon className="size-5" />
                </span>
                <div>
                  <p className="text-body font-semibold">{account.administrator.name}</p>
                  <p className="flex items-center gap-1 text-caption text-secondary">
                    <StarIcon className="size-3.5 text-primary" fill="currentColor" />
                    {account.administrator.rating}
                  </p>
                </div>
                <button
                  type="button"
                  className="ml-auto flex items-center gap-1 rounded-pill bg-primary px-3 py-1.5 text-caption font-semibold text-on-primary"
                >
                  <ChatIcon className="size-4" />
                  Написать
                </button>
              </div>
            </section>

            <section
              aria-labelledby="map-title"
              className="rounded-card border border-line bg-surface p-5 shadow-card md:p-6"
            >
              <div className="flex items-center justify-between">
                <h2 id="map-title" className="text-body">
                  Местоположение
                </h2>
                <span className="text-caption text-primary">Открыть карту</span>
              </div>
              <div className="relative mt-3 h-32 overflow-hidden rounded-control bg-canvas md:h-40">
                <span className="absolute left-0 top-10 h-2 w-full -rotate-6 bg-surface" />
                <span className="absolute left-16 top-0 h-full w-2 rotate-12 bg-surface" />
                <span className="absolute bottom-6 right-0 h-2 w-full rotate-3 bg-surface" />
                <span className="absolute left-1/2 top-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-pill bg-primary text-on-primary shadow-card">
                  <MapPinIcon className="size-5" />
                </span>
              </div>
            </section>
          </div>

          <section
            aria-labelledby="booking-title"
            className="rounded-card border border-line bg-surface p-5 shadow-card md:p-6"
          >
            <h2 id="booking-title" className="text-body">
              Your Booking
            </h2>

            <dl className="mt-4 space-y-3 text-caption">
              <div className="flex items-center gap-3">
                <CalendarIcon className="size-4 shrink-0 text-secondary" />
                <dt className="text-secondary">Даты</dt>
                <dd className="ml-auto text-right font-semibold">
                  {formatDate(account.stay.checkIn)} — {formatDate(account.stay.checkOut)}
                </dd>
              </div>
              <div className="flex items-center gap-3">
                <GuestsIcon className="size-4 shrink-0 text-secondary" />
                <dt className="text-secondary">Гости</dt>
                <dd className="ml-auto text-right font-semibold">{guestLabel}</dd>
              </div>
              <div className="flex items-center gap-3">
                <BedIcon className="size-4 shrink-0 text-secondary" />
                <dt className="text-secondary">Тип комнаты</dt>
                <dd className="ml-auto text-right font-semibold">{account.room.type}</dd>
              </div>
            </dl>

            <div className="mt-5 rounded-control bg-canvas p-4">
              <Barcode code={account.barcode} />
              <p className="mt-2 break-all text-center text-caption tracking-code text-secondary">
                {account.barcode}
              </p>
            </div>

            {paid ? (
              <p className="mt-3 text-caption font-semibold text-success">
                Оплачено · покажите штрих-код на стойке
              </p>
            ) : (
              <p className="mt-3 text-caption text-secondary">
                К оплате {formatMoney(remainingCents(account))} до{" "}
                {formatDate(account.dueDate)}
              </p>
            )}
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
