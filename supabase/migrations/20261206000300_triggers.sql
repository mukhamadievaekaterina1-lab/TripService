-- KeyIn: проверки на стороне базы.
-- Эти же ошибки получает прямой запрос к PostgREST с токеном пользователя,
-- поэтому обойти интерфейс и записать неверные данные нельзя.

begin;

-- Остаток по счёту: сумма брони минус оплаченные платежи.
create or replace function public.remaining_cents(p_account_id uuid)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select b.total_cents::bigint
         - coalesce(sum(p.amount_cents) filter (where p.status = 'paid'), 0)
  from public.trip_accounts a
  join public.bookings b on b.id = a.booking_id
  left join public.payments p on p.account_id = a.id
  where a.id = p_account_id
  group by b.total_cents
$$;

-- Новый профиль появляется автоматически после регистрации в Supabase Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    'tourist',
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists keyin_on_auth_user_created on auth.users;
create trigger keyin_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Роль и отель нельзя повысить самому себе.
create or replace function public.profiles_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if new.id is distinct from old.id then
      raise exception 'ID пользователя менять нельзя' using errcode = '42501';
    end if;
    if new.role is distinct from old.role then
      raise exception 'Роль пользователя меняет только администратор сервиса' using errcode = '42501';
    end if;
    if new.hotel_id is distinct from old.hotel_id then
      raise exception 'Отель пользователя меняет только администратор сервиса' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard
  before update on public.profiles
  for each row execute function public.profiles_guard();

-- Проверка нового платежа.
create or replace function public.payments_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_remaining bigint;
begin
  if new.amount_cents is null or new.amount_cents <= 0 then
    raise exception 'Сумма платежа должна быть больше 0' using errcode = '23514';
  end if;

  if char_length(coalesce(new.comment, '')) > 200 then
    raise exception 'Комментарий длиннее 200 символов' using errcode = '23514';
  end if;

  if auth.uid() is not null then
    if not public.is_tourist() then
      raise exception 'Создавать платежи может только турист' using errcode = '42501';
    end if;
    if not public.owns_account(new.account_id) then
      raise exception 'Нельзя создать платёж по чужому счёту' using errcode = '42501';
    end if;
    if new.created_by is distinct from auth.uid() then
      raise exception 'Автор платежа должен совпадать с пользователем' using errcode = '42501';
    end if;
    if new.status <> 'pending' then
      raise exception 'Новый платёж создаётся в статусе pending' using errcode = '23514';
    end if;
  end if;

  v_remaining := public.remaining_cents(new.account_id);
  if v_remaining is null then
    raise exception 'Счёт не найден' using errcode = '23503';
  end if;
  if new.amount_cents > v_remaining then
    raise exception 'Сумма больше остатка по счёту: доступно % $',
      to_char(v_remaining / 100.0, 'FM999999990.00')
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists payments_before_insert on public.payments;
create trigger payments_before_insert
  before insert on public.payments
  for each row execute function public.payments_before_insert();

-- Проверка изменения: турист меняет сумму и комментарий, админ — только статус.
create or replace function public.payments_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_remaining bigint;
begin
  if new.id is distinct from old.id then
    raise exception 'ID платежа менять нельзя' using errcode = '42501';
  end if;

  v_role := public.current_profile_role();

  if auth.uid() is not null then
    if v_role = 'tourist' then
      if new.account_id is distinct from old.account_id
         or new.created_by is distinct from old.created_by
         or new.status is distinct from old.status
         or new.created_at is distinct from old.created_at
         or new.paid_at is distinct from old.paid_at then
        raise exception 'Турист может менять только сумму и комментарий' using errcode = '42501';
      end if;
      if old.status <> 'pending' then
        raise exception 'Оплаченный платёж менять нельзя' using errcode = '23514';
      end if;
      if new.amount_cents is null or new.amount_cents <= 0 then
        raise exception 'Сумма платежа должна быть больше 0' using errcode = '23514';
      end if;

      v_remaining := public.remaining_cents(new.account_id);
      if new.amount_cents > v_remaining then
        raise exception 'Сумма больше остатка по счёту: доступно % $',
          to_char(v_remaining / 100.0, 'FM999999990.00')
          using errcode = '23514';
      end if;
    elsif v_role = 'admin' then
      if new.amount_cents is distinct from old.amount_cents
         or new.comment is distinct from old.comment
         or new.account_id is distinct from old.account_id
         or new.created_by is distinct from old.created_by
         or new.created_at is distinct from old.created_at then
        raise exception 'Администратор меняет только статус платежа' using errcode = '42501';
      end if;
      if old.status <> 'pending' or new.status not in ('paid', 'insufficient') then
        raise exception 'Недопустимый переход статуса: % → %', old.status, new.status using errcode = '23514';
      end if;

      if new.status = 'paid' then
        v_remaining := public.remaining_cents(new.account_id);
        if new.amount_cents > v_remaining then
          raise exception 'Сумма больше остатка по счёту: доступно % $',
            to_char(v_remaining / 100.0, 'FM999999990.00')
            using errcode = '23514';
        end if;
        new.paid_at := now();
      else
        new.paid_at := null;
      end if;
    else
      raise exception 'Профиль пользователя не найден' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists payments_before_update on public.payments;
create trigger payments_before_update
  before update on public.payments
  for each row execute function public.payments_before_update();

-- Удалять можно только ожидающий платёж; админ не удаляет.
create or replace function public.payments_before_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status <> 'pending' then
    raise exception 'Удалять можно только платёж в статусе pending' using errcode = '23514';
  end if;

  if auth.uid() is not null then
    if public.is_admin() then
      raise exception 'Администратор не удаляет платежи' using errcode = '42501';
    end if;
    if not public.owns_account(old.account_id) then
      raise exception 'Нельзя удалить чужой платёж' using errcode = '42501';
    end if;
  end if;

  return old;
end;
$$;

drop trigger if exists payments_before_delete on public.payments;
create trigger payments_before_delete
  before delete on public.payments
  for each row execute function public.payments_before_delete();

-- Служебные функции не вызываются из API напрямую.
revoke execute on function public.remaining_cents(uuid) from public;
revoke execute on function public.handle_new_user() from public;
revoke execute on function public.profiles_guard() from public;
revoke execute on function public.payments_before_insert() from public;
revoke execute on function public.payments_before_update() from public;
revoke execute on function public.payments_before_delete() from public;

commit;
