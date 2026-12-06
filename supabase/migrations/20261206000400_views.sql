-- KeyIn: представления для экранов платежей.
-- security_invoker = true — RLS базовых таблиц применяется к тому, кто читает view:
-- турист видит только свои строки, администратор — только строки своего отеля.

begin;

create or replace view public.payment_overview
with (security_invoker = true) as
select
  p.id,
  p.account_id,
  p.amount_cents,
  p.status,
  p.comment,
  p.created_by,
  p.created_at,
  p.paid_at,
  a.balance_cents,
  a.due_date,
  b.id as booking_id,
  b.check_in,
  b.check_out,
  r.number as room_number,
  r.type as room_type,
  h.id as hotel_id,
  h.name as hotel_name,
  g.id as guest_id,
  g.full_name as guest_name
from public.payments p
join public.trip_accounts a on a.id = p.account_id
join public.bookings b on b.id = a.booking_id
join public.rooms r on r.id = b.room_id
join public.hotels h on h.id = r.hotel_id
join public.booking_guests bg on bg.booking_id = b.id and bg.role = 'main'
join public.profiles g on g.id = bg.guest_id;

-- Счёт поездки без зависимости от платежей: нужен для пустого состояния
-- и формы нового платежа, когда платежей ещё нет.
create or replace view public.account_overview
with (security_invoker = true) as
select
  a.id as account_id,
  a.balance_cents,
  a.due_date,
  b.id as booking_id,
  b.check_in,
  b.check_out,
  b.total_cents,
  b.total_cents::bigint - coalesce(paid.amount_cents, 0) as remaining_cents,
  r.number as room_number,
  r.type as room_type,
  h.id as hotel_id,
  h.name as hotel_name,
  g.id as guest_id,
  g.full_name as guest_name
from public.trip_accounts a
join public.bookings b on b.id = a.booking_id
join public.rooms r on r.id = b.room_id
join public.hotels h on h.id = r.hotel_id
join public.booking_guests bg on bg.booking_id = b.id and bg.role = 'main'
join public.profiles g on g.id = bg.guest_id
left join lateral (
  select sum(p.amount_cents)::bigint as amount_cents
  from public.payments p
  where p.account_id = a.id and p.status = 'paid'
) paid on true;

revoke all on public.payment_overview from anon;
revoke all on public.account_overview from anon;
grant select on public.payment_overview to authenticated;
grant select on public.account_overview to authenticated;

commit;
