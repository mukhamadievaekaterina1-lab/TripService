-- Возврат демо-состояния перед e2e.
-- Выполнять в Supabase SQL Editor (роль postgres): auth.uid() = null,
-- поэтому проверки ролей внутри триггеров пропускаются.
--
-- Ожидается, что таблицы bookings/trip_accounts созданы из supabase/seed.sql
-- и у tourist1 остаток 60 $ (560 − 500). Скрипт удаляет все платежи,
-- включая созданные во время ручных проверок, и возвращает seed-платёж 500 $.

begin;

-- 1. Перевести всё в pending: delete-триггер разрешает удалять только pending.
update public.payments
set status = 'pending',
    paid_at = null;

-- 2. Удалить все платежи (и pending, и ранее оплаченные).
delete from public.payments;

-- 3. Вернуть оплаченные 500 $ по счёту tourist1.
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
