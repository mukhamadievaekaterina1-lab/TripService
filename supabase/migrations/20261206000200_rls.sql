-- KeyIn: RLS и политики доступа.
-- Принцип: турист видит только свои данные, администратор — только свой отель.
-- Запись есть только у payments (CRUD) и profiles (имя); остальное — чтение.

begin;

alter table public.hotels enable row level security;
alter table public.rooms enable row level security;
alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_guests enable row level security;
alter table public.trip_accounts enable row level security;
alter table public.payments enable row level security;

-- Помощники читают профиль в обход RLS, чтобы политики не рекурсировали.
create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.role from public.profiles p where p.id = auth.uid()
$$;

create or replace function public.current_hotel_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.hotel_id from public.profiles p where p.id = auth.uid()
$$;

create or replace function public.is_tourist()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_profile_role() = 'tourist'
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_profile_role() = 'admin'
$$;

create or replace function public.owns_account(p_account_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.trip_accounts a
    join public.booking_guests bg on bg.booking_id = a.booking_id
    where a.id = p_account_id
      and bg.guest_id = auth.uid()
      and bg.role = 'main'
  )
$$;

create or replace function public.admin_can_view_account(p_account_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.trip_accounts a
    join public.bookings b on b.id = a.booking_id
    join public.rooms r on r.id = b.room_id
    where a.id = p_account_id
      and public.is_admin()
      and r.hotel_id = public.current_hotel_id()
  )
$$;

create or replace function public.admin_can_view_guest(p_guest_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.booking_guests bg
    join public.bookings b on b.id = bg.booking_id
    join public.rooms r on r.id = b.room_id
    where bg.guest_id = p_guest_id
      and public.is_admin()
      and r.hotel_id = public.current_hotel_id()
  )
$$;

create or replace function public.can_view_booking(p_booking_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.booking_guests bg
    where bg.booking_id = p_booking_id
      and bg.guest_id = auth.uid()
  )
  or exists (
    select 1
    from public.bookings b
    join public.rooms r on r.id = b.room_id
    where b.id = p_booking_id
      and public.is_admin()
      and r.hotel_id = public.current_hotel_id()
  )
$$;

-- profiles: свой профиль; админ видит гостей своего отеля.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.admin_can_view_guest(id));

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- hotels / rooms: справочники, только чтение.
drop policy if exists hotels_select on public.hotels;
create policy hotels_select on public.hotels
  for select to authenticated
  using (true);

drop policy if exists rooms_select on public.rooms;
create policy rooms_select on public.rooms
  for select to authenticated
  using (true);

-- bookings / booking_guests: свои или своего отеля.
drop policy if exists bookings_select on public.bookings;
create policy bookings_select on public.bookings
  for select to authenticated
  using (public.can_view_booking(id));

drop policy if exists booking_guests_select on public.booking_guests;
create policy booking_guests_select on public.booking_guests
  for select to authenticated
  using (public.can_view_booking(booking_id));

-- trip_accounts: свой счёт или счёт гостя своего отеля.
drop policy if exists trip_accounts_select on public.trip_accounts;
create policy trip_accounts_select on public.trip_accounts
  for select to authenticated
  using (public.owns_account(id) or public.admin_can_view_account(id));

-- payments: полный CRUD у туриста по своим платежам в статусе pending.
drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments
  for select to authenticated
  using (public.owns_account(account_id) or public.admin_can_view_account(account_id));

drop policy if exists payments_insert_tourist on public.payments;
create policy payments_insert_tourist on public.payments
  for insert to authenticated
  with check (
    public.is_tourist()
    and public.owns_account(account_id)
    and status = 'pending'
    and created_by = auth.uid()
  );

drop policy if exists payments_update_tourist on public.payments;
create policy payments_update_tourist on public.payments
  for update to authenticated
  using (
    public.is_tourist()
    and public.owns_account(account_id)
    and status = 'pending'
  )
  with check (
    public.is_tourist()
    and public.owns_account(account_id)
    and status = 'pending'
    and created_by = auth.uid()
  );

drop policy if exists payments_update_admin on public.payments;
create policy payments_update_admin on public.payments
  for update to authenticated
  using (public.is_admin() and public.admin_can_view_account(account_id))
  with check (public.is_admin() and public.admin_can_view_account(account_id));

drop policy if exists payments_delete_tourist on public.payments;
create policy payments_delete_tourist on public.payments
  for delete to authenticated
  using (
    public.is_tourist()
    and public.owns_account(account_id)
    and status = 'pending'
  );

-- Права на таблицы. Без входа не читаем ничего.
revoke all on public.hotels from anon;
revoke all on public.rooms from anon;
revoke all on public.profiles from anon;
revoke all on public.bookings from anon;
revoke all on public.booking_guests from anon;
revoke all on public.trip_accounts from anon;
revoke all on public.payments from anon;

grant select on public.hotels, public.rooms to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.bookings, public.booking_guests, public.trip_accounts to authenticated;
grant select, insert, update, delete on public.payments to authenticated;

grant execute on function public.current_profile_role() to authenticated;
grant execute on function public.current_hotel_id() to authenticated;
grant execute on function public.is_tourist() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.owns_account(uuid) to authenticated;
grant execute on function public.admin_can_view_account(uuid) to authenticated;
grant execute on function public.admin_can_view_guest(uuid) to authenticated;
grant execute on function public.can_view_booking(uuid) to authenticated;

commit;
