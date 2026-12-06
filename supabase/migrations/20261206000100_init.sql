-- KeyIn: таблицы под основную сущность «Платёж».
-- Порядок применения: 001 → 002 (RLS) → 003 (триггеры) → seed.sql.
-- Карты не храним: в интерфейсе остаётся маска •••• 9018 из мока.

begin;

create table if not exists public.hotels (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  address text not null default '' check (char_length(address) <= 200),
  city text not null default '' check (char_length(city) <= 120),
  created_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels (id) on delete cascade,
  number text not null check (char_length(number) between 1 and 20),
  type text not null check (char_length(type) between 1 and 80),
  capacity smallint not null check (capacity > 0),
  price_per_night_cents integer not null check (price_per_night_cents > 0),
  created_at timestamptz not null default now(),
  unique (hotel_id, number)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'tourist' check (role in ('tourist', 'admin')),
  full_name text not null default '' check (char_length(full_name) <= 120),
  hotel_id uuid references public.hotels (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete restrict,
  check_in date not null,
  check_out date not null,
  guests smallint not null check (guests > 0),
  rooms smallint not null check (rooms > 0),
  total_cents integer not null check (total_cents > 0),
  barcode text not null unique check (char_length(barcode) between 8 and 64),
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled', 'completed')),
  created_at timestamptz not null default now(),
  constraint bookings_dates_check check (check_out > check_in)
);

create table if not exists public.booking_guests (
  booking_id uuid not null references public.bookings (id) on delete cascade,
  guest_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'main' check (role in ('main', 'companion')),
  primary key (booking_id, guest_id)
);

-- В одной брони ровно один основной гость.
create unique index if not exists booking_guests_one_main_idx
  on public.booking_guests (booking_id)
  where role = 'main';

create table if not exists public.trip_accounts (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  balance_cents integer not null default 0 check (balance_cents >= 0),
  due_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.trip_accounts (id) on delete cascade,
  amount_cents integer not null check (amount_cents > 0 and amount_cents <= 100000000),
  status text not null default 'pending' check (status in ('pending', 'paid', 'insufficient')),
  comment text not null default '' check (char_length(comment) <= 200),
  created_by uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists rooms_hotel_id_idx on public.rooms (hotel_id);
create index if not exists bookings_room_id_idx on public.bookings (room_id);
create index if not exists booking_guests_guest_id_idx on public.booking_guests (guest_id);
create index if not exists payments_account_id_idx on public.payments (account_id);
create index if not exists payments_status_idx on public.payments (status);
create index if not exists payments_created_by_idx on public.payments (created_by);

comment on table public.payments is 'Основная сущность KeyIn: платёж по остатку за номер';
comment on column public.payments.status is 'pending — ожидает, paid — оплачено, insufficient — не хватает средств';
comment on column public.bookings.total_cents is 'Сумма брони в копейках; остаток = total_cents минус оплаченные платежи';

commit;
