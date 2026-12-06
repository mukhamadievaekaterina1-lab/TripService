-- KeyIn: тестовые данные для записи и проверки RLS.
-- Запускать после миграций и после создания трёх пользователей в Supabase Auth:
--   tourist1@keyin.test — с платежами
--   tourist2@keyin.test — без платежей (пустое состояние)
--   admin@keyin.test    — администратор отеля
-- Пароли в репозиторий не попадают.

begin;

do $$
begin
  if not exists (select 1 from auth.users where email = 'tourist1@keyin.test') then
    raise exception 'Нет пользователя tourist1@keyin.test — создайте его в Supabase Auth';
  end if;
  if not exists (select 1 from auth.users where email = 'tourist2@keyin.test') then
    raise exception 'Нет пользователя tourist2@keyin.test — создайте его в Supabase Auth';
  end if;
  if not exists (select 1 from auth.users where email = 'admin@keyin.test') then
    raise exception 'Нет пользователя admin@keyin.test — создайте его в Supabase Auth';
  end if;
end $$;

insert into public.hotels (id, name, address, city)
values (
  '11111111-1111-4111-8111-111111111111',
  'Hilton',
  'ул. Большая Морская 12',
  'Санкт-Петербург'
)
on conflict (id) do update
set name = excluded.name,
    address = excluded.address,
    city = excluded.city;

insert into public.rooms (id, hotel_id, number, type, capacity, price_per_night_cents)
values
  ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', '711', 'Master Room', 3, 18000),
  ('22222222-2222-4222-8222-333333333333', '11111111-1111-4111-8111-111111111111', '712', 'Standard Room', 2, 12000)
on conflict (id) do update
set hotel_id = excluded.hotel_id,
    number = excluded.number,
    type = excluded.type,
    capacity = excluded.capacity,
    price_per_night_cents = excluded.price_per_night_cents;

-- Профили: триггер handle_new_user уже мог их создать, поэтому upsert.
insert into public.profiles (id, role, full_name, hotel_id)
select id, 'tourist', 'Белоусова Екатерина', null
from auth.users
where email = 'tourist1@keyin.test'
on conflict (id) do update
set role = excluded.role,
    full_name = excluded.full_name,
    hotel_id = excluded.hotel_id;

insert into public.profiles (id, role, full_name, hotel_id)
select id, 'tourist', 'Иван Петров', null
from auth.users
where email = 'tourist2@keyin.test'
on conflict (id) do update
set role = excluded.role,
    full_name = excluded.full_name,
    hotel_id = excluded.hotel_id;

insert into public.profiles (id, role, full_name, hotel_id)
select id, 'admin', 'Рита', '11111111-1111-4111-8111-111111111111'
from auth.users
where email = 'admin@keyin.test'
on conflict (id) do update
set role = excluded.role,
    full_name = excluded.full_name,
    hotel_id = excluded.hotel_id;

-- Бронь туриста 1: остаток 60.00 $ (56 000 − 50 000 копеек).
insert into public.bookings (
  id, room_id, check_in, check_out, guests, rooms, total_cents, barcode, status
)
values (
  '33333333-3333-4333-8333-333333333333',
  '22222222-2222-4222-8222-222222222222',
  '2026-12-14',
  '2026-12-23',
  3,
  1,
  56000,
  '06158310-5427-471d-af1f-bd9029b',
  'confirmed'
)
on conflict (id) do update
set room_id = excluded.room_id,
    check_in = excluded.check_in,
    check_out = excluded.check_out,
    guests = excluded.guests,
    rooms = excluded.rooms,
    total_cents = excluded.total_cents,
    barcode = excluded.barcode,
    status = excluded.status;

-- Бронь туриста 2: платежей нет, нужна для пустого состояния.
insert into public.bookings (
  id, room_id, check_in, check_out, guests, rooms, total_cents, barcode, status
)
values (
  '33333333-3333-4333-8333-444444444444',
  '22222222-2222-4222-8222-333333333333',
  '2026-12-20',
  '2026-12-24',
  2,
  1,
  12000,
  '06158310-5427-471d-af1f-bd9029c',
  'confirmed'
)
on conflict (id) do update
set room_id = excluded.room_id,
    check_in = excluded.check_in,
    check_out = excluded.check_out,
    guests = excluded.guests,
    rooms = excluded.rooms,
    total_cents = excluded.total_cents,
    barcode = excluded.barcode,
    status = excluded.status;

insert into public.booking_guests (booking_id, guest_id, role)
select '33333333-3333-4333-8333-333333333333', id, 'main'
from auth.users
where email = 'tourist1@keyin.test'
on conflict (booking_id, guest_id) do update set role = excluded.role;

insert into public.booking_guests (booking_id, guest_id, role)
select '33333333-3333-4333-8333-444444444444', id, 'main'
from auth.users
where email = 'tourist2@keyin.test'
on conflict (booking_id, guest_id) do update set role = excluded.role;

insert into public.trip_accounts (id, booking_id, balance_cents, due_date)
values (
  '44444444-4444-4444-8444-444444444444',
  '33333333-3333-4333-8333-333333333333',
  346952,
  '2026-12-14'
)
on conflict (id) do update
set booking_id = excluded.booking_id,
    balance_cents = excluded.balance_cents,
    due_date = excluded.due_date;

insert into public.trip_accounts (id, booking_id, balance_cents, due_date)
values (
  '44444444-4444-4444-8444-555555555555',
  '33333333-3333-4333-8333-444444444444',
  5000,
  '2026-12-20'
)
on conflict (id) do update
set booking_id = excluded.booking_id,
    balance_cents = excluded.balance_cents,
    due_date = excluded.due_date;

-- Оплаченные 500.00 $ из 560.00 $: остаток 60.00 $.
insert into public.payments (
  id, account_id, amount_cents, status, comment, created_by, created_at, paid_at
)
select
  '55555555-5555-4555-8555-555555555555',
  '44444444-4444-4444-8444-444444444444',
  50000,
  'paid',
  'Предоплата при заселении',
  id,
  now() - interval '2 days',
  now() - interval '2 days'
from auth.users
where email = 'tourist1@keyin.test'
on conflict (id) do update
set account_id = excluded.account_id,
    amount_cents = excluded.amount_cents,
    status = excluded.status,
    comment = excluded.comment,
    created_by = excluded.created_by,
    paid_at = excluded.paid_at;

commit;
