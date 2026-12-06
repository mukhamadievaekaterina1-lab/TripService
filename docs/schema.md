# Схема данных KeyIn

Основная сущность по `PRODUCT.md` — **платёж по остатку за номер**. В базе это таблица `payments`; остальные таблицы дают ей счёт, бронь, гостя, номер и отель.

Схема реализована миграциями в `supabase/migrations/` и тестовыми данными в `supabase/seed.sql`. Карты не хранятся: в интерфейсе остаётся маска `•••• 9018` из мока. Администратор — не отдельная таблица, а `profiles.role = 'admin'` с привязкой к отелю.

## Как применить

1. Создать проект Supabase.
2. Положить `NEXT_PUBLIC_SUPABASE_URL` и `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` в `.env.local` (в репозиторий не коммитить).
3. В SQL Editor выполнить по порядку:
   - `supabase/migrations/20261206000100_init.sql`
   - `supabase/migrations/20261206000200_rls.sql`
   - `supabase/migrations/20261206000300_triggers.sql`
   - `supabase/migrations/20261206000400_views.sql`
4. В Authentication → Users создать трёх пользователей и записать пароли:
   - `tourist1@keyin.test` — с платежами;
   - `tourist2@keyin.test` — без платежей;
   - `admin@keyin.test` — администратор отеля.
5. Выполнить `supabase/seed.sql`.

Порядок миграций важен: `002` включает RLS, `003` создаёт триггеры и автоматическое создание профиля.

## Связи

```mermaid
erDiagram
    HOTEL ||--o{ ROOM : "1:N"
    HOTEL ||--o{ PROFILE : "1:N (админы)"
    ROOM ||--o{ BOOKING : "1:N"
    PROFILE ||--o{ BOOKING_GUEST : "1:N"
    BOOKING ||--o{ BOOKING_GUEST : "1:N"
    BOOKING ||--|| TRIP_ACCOUNT : "1:1"
    TRIP_ACCOUNT ||--o{ PAYMENT : "1:N"
```

| От | К | Тип | Смысл |
|---|---|---|---|
| `hotels` | `rooms` | **1:N** | у отеля много номеров |
| `hotels` | `profiles` | **1:N** | у отеля несколько администраторов |
| `rooms` | `bookings` | **1:N** | номер бронируют много раз |
| `profiles` | `booking_guests` | **1:N** | гость участвует в нескольких бронях |
| `bookings` | `booking_guests` | **1:N** | в брони несколько гостей |
| `bookings` | `trip_accounts` | **1:1** | у брони ровно один счёт поездки |
| `trip_accounts` | `payments` | **1:N** | по счёту несколько попыток оплаты |

`booking_guests` — связка многие-ко-многим между `profiles` и `bookings`; частичный уникальный индекс `booking_guests_one_main_idx` разрешает только одного основного гостя на бронь.

## Таблицы

### `hotels` — отели

| Поле | Тип | Ограничения |
|---|---|---|
| `id` | `uuid` | PK, `gen_random_uuid()` |
| `name` | `text` | not null, 1–120 символов |
| `address` | `text` | not null, до 200 символов |
| `city` | `text` | not null, до 120 символов |
| `created_at` | `timestamptz` | not null, `now()` |

### `rooms` — номера

| Поле | Тип | Ограничения |
|---|---|---|
| `id` | `uuid` | PK |
| `hotel_id` | `uuid` | FK → `hotels.id`, `on delete cascade` |
| `number` | `text` | not null, 1–20 символов |
| `type` | `text` | not null, 1–80 символов |
| `capacity` | `smallint` | > 0 |
| `price_per_night_cents` | `integer` | > 0 |
| `created_at` | `timestamptz` | not null, `now()` |

Уникальность: `(hotel_id, number)`. Индекс: `rooms_hotel_id_idx`.

### `profiles` — профили (гости и администраторы)

| Поле | Тип | Ограничения |
|---|---|---|
| `id` | `uuid` | PK, FK → `auth.users.id`, `on delete cascade` |
| `role` | `text` | not null, `tourist` или `admin` |
| `full_name` | `text` | not null, до 120 символов |
| `hotel_id` | `uuid` | FK → `hotels.id`, null у туриста |
| `created_at` | `timestamptz` | not null, `now()` |

Профиль создаёт триггер `keyin_on_auth_user_created` после регистрации. Роль по умолчанию — `tourist`.

### `bookings` — бронирования

| Поле | Тип | Ограничения |
|---|---|---|
| `id` | `uuid` | PK |
| `room_id` | `uuid` | FK → `rooms.id`, `on delete restrict` |
| `check_in` | `date` | not null |
| `check_out` | `date` | not null, больше `check_in` |
| `guests` | `smallint` | > 0 |
| `rooms` | `smallint` | > 0 |
| `total_cents` | `integer` | > 0, сумма брони в копейках |
| `barcode` | `text` | not null, unique, 8–64 символа |
| `status` | `text` | `confirmed` / `cancelled` / `completed` |
| `created_at` | `timestamptz` | not null, `now()` |

Индекс: `bookings_room_id_idx`.

### `booking_guests` — гости брони (M:N)

| Поле | Тип | Ограничения |
|---|---|---|
| `booking_id` | `uuid` | FK → `bookings.id`, `on delete cascade` |
| `guest_id` | `uuid` | FK → `profiles.id`, `on delete cascade` |
| `role` | `text` | `main` или `companion` |

PK: `(booking_id, guest_id)`. Частичный уникальный индекс: один `main` на бронь.

### `trip_accounts` — счёт поездки

| Поле | Тип | Ограничения |
|---|---|---|
| `id` | `uuid` | PK |
| `booking_id` | `uuid` | FK → `bookings.id`, unique, `on delete cascade` |
| `balance_cents` | `integer` | ≥ 0 |
| `due_date` | `date` | not null |
| `created_at` | `timestamptz` | not null, `now()` |

### `payments` — платежи ⭐ основная сущность

| Поле | Тип | Ограничения |
|---|---|---|
| `id` | `uuid` | PK |
| `account_id` | `uuid` | FK → `trip_accounts.id`, `on delete cascade` |
| `amount_cents` | `integer` | > 0 и ≤ 100 000 000 |
| `status` | `text` | `pending` / `paid` / `insufficient` |
| `comment` | `text` | not null, до 200 символов |
| `created_by` | `uuid` | FK → `profiles.id`, default `auth.uid()` |
| `created_at` | `timestamptz` | not null, `now()` |
| `paid_at` | `timestamptz` | заполняется триггером при оплате |

Индексы: `payments_account_id_idx`, `payments_status_idx`, `payments_created_by_idx`.

Остаток по счёту не хранится отдельным полем: он считается как `bookings.total_cents` минус сумма платежей со статусом `paid` (функция `remaining_cents`).

### `payment_overview` — представление для списка

`create view … with (security_invoker = true)` — представление не обходит RLS: турист видит свои строки, администратор — строки своего отеля. Отдаёт платёж вместе с отелем, номером, датами, гостем и балансом счёта, чтобы интерфейсу не делать пять запросов.

### `account_overview` — представление для счёта

Тот же `security_invoker = true`. Отдаёт счёт поездки вместе с бронью, номером, отелем и основным гостем, а остаток считает подзапросом по `paid`-платежам. Нужно для пустого состояния и формы нового платежа: у туриста может ещё не быть ни одного платежа, поэтому `payment_overview` для этой задачи не подходит.

Доступ: `grant select to authenticated`, `revoke from anon`.

## RLS

RLS включён на всех семи таблицах. Подробная матрица и фактические ответы запросов — в `docs/security.md`.

| Таблица | Турист | Администратор |
|---|---|---|
| `profiles` | читает себя, меняет имя | читает гостей своего отеля |
| `hotels`, `rooms` | читает | читает |
| `bookings` | читает свои | читает своего отеля |
| `booking_guests` | читает свои | читает своего отеля |
| `trip_accounts` | читает свои | читает своего отеля |
| `payments` | читает, создаёт, меняет и удаляет свои в статусе `pending` | читает своего отеля, меняет только статус |

Помощники политик: `current_profile_role()`, `current_hotel_id()`, `is_tourist()`, `is_admin()`, `owns_account(uuid)`, `admin_can_view_account(uuid)`, `admin_can_view_guest(uuid)`, `can_view_booking(uuid)`. Все — `security definer` с `search_path = public`, чтобы политики не зацикливались.

Записывать в `hotels`, `rooms`, `bookings`, `booking_guests`, `trip_accounts` через API нельзя: политик на `insert/update/delete` нет. Данные создаются сидом через SQL Editor.

## Триггеры и проверки

| Триггер | Что запрещает |
|---|---|
| `keyin_on_auth_user_created` | — создаёт профиль после регистрации |
| `profiles_guard` | менять себе `role` и `hotel_id`, менять `id` |
| `payments_before_insert` | сумму ≤ 0, комментарий > 200, чужой счёт, статус не `pending`, сумму больше остатка |
| `payments_before_update` | туристу — менять статус/счёт/автора, править оплаченный платёж; админу — менять сумму/комментарий, переходить из `paid`; сумму больше остатка |
| `payments_before_delete` | удалять оплаченный платёж, чужой платёж, удалять админу |

Ошибки базы возвращаются в API как HTTP 400/403 с текстом, поэтому прямой запрос к PostgREST с токеном пользователя тоже не проходит.

## Тестовые данные

| Что | Значение |
|---|---|
| Отель | Hilton, ул. Большая Морская 12, Санкт-Петербург |
| Номер | 711, Master Room, 3 гостя |
| Бронь туриста 1 | 14–23 декабря 2026, 3 гостя, сумма 560,00 $ |
| Счёт туриста 1 | баланс 3 469,52 $, срок 14.12.2026 |
| Платёж туриста 1 | 500,00 $, статус `paid`; остаток 60,00 $ |
| Турист 2 | номер 712, счёт 50,00 $, платежей нет — пустое состояние |
| Администратор | Рита, отель Hilton |

## Проверка после применения

```sql
-- RLS включён везде
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- Политики
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- Остаток по счёту туриста 1: 6000 копеек = 60.00 $
select public.remaining_cents('44444444-4444-4444-8444-444444444444');
```

## Решения

- Схема из семи таблиц вместо одной плоской `TripAccount` — `DECISIONS.md`, запись «Схема данных».
- Роль в `profiles`, а не в JWT — `DECISIONS.md`, запись «Роли и RLS».
- Проверки в базе, а не только в серверном коде — `DECISIONS.md`, запись «Проверка на сервере».
- Карты не хранятся — `DECISIONS.md`, запись «Данные карт».
