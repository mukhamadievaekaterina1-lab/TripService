# Безопасность: доступ, секреты и проверки в обход интерфейса

Документ фиксирует, что именно закрыто в базе и какие ответы возвращает Supabase, если обращаться к нему напрямую, без приложения.

## 1. Аудит секретов

Проверялась вся история репозитория, а не только последний коммит.

| Что проверили | Команда | Результат |
| --- | --- | --- |
| Утечки в истории | `gitleaks git . --redact --verbose` | 17 коммитов, `no leaks found` |
| Файлы окружения в git | `git ls-files` | только `.env.example`, значений ключей в нём нет |
| Реальный `.env.local` | `git check-ignore -v .env.local` | игнорируется правилом `.env*` из `.gitignore`, в историю не попадал |
| Ключи в коде | поиск `sb_secret_`, `service_role`, `eyJhbGci`, `postgres://` по всем коммитам | найдены только упоминания в документации и запретах, самих ключей нет |

Вывод: настоящие ключи в репозиторий не попадали, перевыпуск не требуется. В коде и на клиенте используется только publishable-ключ; secret/service_role не применяются нигде, включая серверные экшены.

Правила, которые действуют дальше:

- `.env.local` не коммитится и не показывается на записи экрана;
- пароли тестовых пользователей хранятся вне репозитория и не пересылаются в чат;
- в записи и скриншотах не должно быть вкладки Supabase с secret-ключом.

## 2. Матрица доступа

Роль хранится в `profiles.role` и читается политиками на сервере. Подменить её из интерфейса нельзя: триггер `profiles_guard` отклоняет изменение `role` и `hotel_id`.

| Таблица | Без входа (`anon`) | Турист | Администратор |
| --- | --- | --- | --- |
| `hotels`, `rooms` | нет доступа | читает | читает |
| `profiles` | нет доступа | читает себя, меняет имя | читает себя и гостей своего отеля |
| `bookings`, `booking_guests`, `trip_accounts` | нет доступа | читает свои | читает своего отеля |
| `payments` | нет доступа | читает свои, создаёт, меняет и удаляет свои `pending` | читает своего отеля, меняет только статус |
| `payment_overview`, `account_overview` | нет доступа | строки своих счетов | строки счетов своего отеля |

Запись в `payments` проверяется трижды:

1. в браузере — `lib/payments/validation.ts` показывает ошибку до отправки;
2. в серверном экшене — та же проверка повторяется, клиенту не доверяем;
3. в базе — constraints и триггеры `payments_before_insert/update/delete`; они срабатывают при любом клиенте, включая прямой запрос к PostgREST.

## 3. Проверки в обход интерфейса

Дата запуска: 06.12.2026, 11:24. Запросы шли напрямую в PostgREST, без интерфейса приложения. Токены получены через `POST /auth/v1/token?grant_type=password`; пароли вводились локально в `scripts/security-check.ps1` и в файл не записались.

### 3.1. Кто выполняет запрос

```text
GET /rest/v1/profiles?select=id,full_name,role   (tourist1)
Статус: 200
Ответ: [{"id":"a71a3b0b-a3fe-4ae1-bd91-0206f686e9ef","full_name":"Белоусова Екатерина","role":"tourist"}]
```

```text
GET /rest/v1/profiles?select=id,full_name,role   (tourist2)
Статус: 200
Ответ: [{"id":"6810e831-780b-4f66-a0f9-7ff73bb9545d","full_name":"Иван Петров","role":"tourist"}]
```

```text
GET /rest/v1/profiles?select=id,full_name,role   (admin)
Статус: 200
Ответ: [{"id":"a71a3b0b-a3fe-4ae1-bd91-0206f686e9ef","full_name":"Белоусова Екатерина","role":"tourist"},
 {"id":"6810e831-780b-4f66-a0f9-7ff73bb9545d","full_name":"Иван Петров","role":"tourist"},
 {"id":"8f082b1b-0b28-43ca-ba2e-1a3554191b27","full_name":"Рита","role":"admin"}]
```

Администратор видит свой профиль и профили гостей своего отеля, но не чужих администраторов и не профили из других отелей.

### 3.2. Без входа

```text
GET /rest/v1/payments?select=id,amount_cents,status
Статус: 401
Ответ: {"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.payments TO anon;","message":"permission denied for table payments"}
```

```text
GET /rest/v1/payment_overview?select=amount_cents,status
Статус: 401
Ответ: {"code":"42501","details":null,"hint":null,"message":"permission denied for view payment_overview"}
```

Без токена не читается ни таблица, ни представление: у `anon` отозваны права, а не только включён RLS.

### 3.3. Турист 1: свои данные

```text
GET /rest/v1/payment_overview?select=id,amount_cents,status,guest_name&order=created_at.desc
Статус: 200
Ответ: [{"id":"55555555-5555-4555-8555-555555555555","amount_cents":50000,"status":"paid","guest_name":"Белоусова Екатерина"}]
```

```text
GET /rest/v1/account_overview?select=account_id,remaining_cents,due_date,room_number
Статус: 200
Ответ: [{"account_id":"44444444-4444-4444-8444-444444444444","remaining_cents":6000,"due_date":"2026-12-14","room_number":"711"}]
```

Создание платежа в пределах остатка (60.00 $):

```text
POST /rest/v1/payments
Тело: {"account_id":"44444444-4444-4444-8444-444444444444","amount_cents":6000,"comment":"Проверка RLS: временный платёж"}
Статус: 201
Ответ: [{"id":"f44f139c-676a-43bd-8cc7-2b894b1504ef","account_id":"44444444-4444-4444-8444-444444444444","amount_cents":6000,"status":"pending","created_by":"a71a3b0b-a3fe-4ae1-bd91-0206f686e9ef","paid_at":null}]
```

Комментарий в ответе сокращён; консоль Windows отправила кириллицу как `?`, на данные и проверки это не влияет — платёж удалён в проверке 22.

### 3.4. Турист 1: запрещённые действия

Сумма больше остатка:

```text
POST /rest/v1/payments
Тело: {"account_id":"44444444-4444-4444-8444-444444444444","amount_cents":999999,"comment":"Больше остатка"}
Статус: 400
Ответ: {"code":"23514","details":null,"hint":null,"message":"Сумма больше остатка по счёту: доступно 60.00 $"}
```

Платёж по чужому счёту (счёт tourist2):

```text
POST /rest/v1/payments
Тело: {"account_id":"44444444-4444-4444-8444-555555555555","amount_cents":100,"comment":"Чужой счёт"}
Статус: 403
Ответ: {"code":"42501","details":null,"hint":null,"message":"Нельзя создать платёж по чужому счёту"}
```

Попытка создать платёж сразу оплаченным:

```text
POST /rest/v1/payments
Тело: {"account_id":"44444444-4444-4444-8444-444444444444","amount_cents":100,"status":"paid"}
Статус: 400
Ответ: {"code":"23514","details":null,"hint":null,"message":"Новый платёж создаётся в статусе pending"}
```

Повышение своей роли:

```text
PATCH /rest/v1/profiles?id=eq.a71a3b0b-a3fe-4ae1-bd91-0206f686e9ef
Тело: {"role":"admin"}
Статус: 403
Ответ: {"code":"42501","details":null,"hint":null,"message":"Роль пользователя меняет только администратор сервиса"}
```

Изменение суммы сверх остатка:

```text
PATCH /rest/v1/payments?id=eq.f44f139c-676a-43bd-8cc7-2b894b1504ef
Тело: {"amount_cents":7000}
Статус: 400
Ответ: {"code":"23514","details":null,"hint":null,"message":"Сумма больше остатка по счёту: доступно 60.00 $"}
```

Изменение и удаление оплаченного платежа:

```text
PATCH /rest/v1/payments?id=eq.55555555-5555-4555-8555-555555555555
Тело: {"comment":"Правка оплаченного"}
Статус: 200
Ответ: []
```

```text
DELETE /rest/v1/payments?id=eq.55555555-5555-4555-8555-555555555555
Статус: 200
Ответ: []
```

Ответ `200` с пустым массивом здесь означает «изменено 0 строк»: политика `payments_update_tourist` и триггер `payments_before_delete` не отдают оплаченную строку туристу. Платёж остался в базе с прежними значениями — это подтверждает проверка 23.

### 3.5. Турист 2: изоляция

```text
GET /rest/v1/payment_overview?select=id,amount_cents,status
Статус: 200
Ответ: [{"id":"d1c6984d-8ce2-47dd-9bd6-c491742e8ded","amount_cents":6000,"status":"pending"}]
```

В момент проверки у tourist2 был собственный платёж на 60 $, созданный при ручной проверке интерфейса. Чужих строк в ответе нет — только своя. После удаления этого платежа список пуст.

Чужой платёж по id не виден, не меняется и не удаляется:

```text
GET /rest/v1/payments?select=id,amount_cents&id=eq.f44f139c-676a-43bd-8cc7-2b894b1504ef
Статус: 200
Ответ: []
```

```text
PATCH /rest/v1/payments?id=eq.f44f139c-676a-43bd-8cc7-2b894b1504ef
Тело: {"comment":"Чужая правка"}
Статус: 200
Ответ: []
```

```text
DELETE /rest/v1/payments?id=eq.f44f139c-676a-43bd-8cc7-2b894b1504ef
Статус: 200
Ответ: []
```

Все три запроса вернули 0 строк: RLS отфильтровала чужой платёж. После них платёж tourist1 по-прежнему существовал и был удалён только владельцем в проверке 22.

### 3.6. Администратор

```text
GET /rest/v1/payment_overview?select=id,amount_cents,status,guest_name&order=created_at.desc
Статус: 200
Ответ: [{"id":"f44f139c-676a-43bd-8cc7-2b894b1504ef","amount_cents":6000,"status":"pending","guest_name":"Белоусова Екатерина"},
 {"id":"d1c6984d-8ce2-47dd-9bd6-c491742e8ded","amount_cents":6000,"status":"pending","guest_name":"Иван Петров"},
 {"id":"55555555-5555-4555-8555-555555555555","amount_cents":50000,"status":"paid","guest_name":"Белоусова Екатерина"}]
```

```text
GET /rest/v1/profiles?select=id,full_name,role&order=role
Статус: 200
Ответ: [{"id":"8f082b1b-0b28-43ca-ba2e-1a3554191b27","full_name":"Рита","role":"admin"},
 {"id":"a71a3b0b-a3fe-4ae1-bd91-0206f686e9ef","full_name":"Белоусова Екатерина","role":"tourist"},
 {"id":"6810e831-780b-4f66-a0f9-7ff73bb9545d","full_name":"Иван Петров","role":"tourist"}]
```

Администратору нельзя менять сумму — только статус:

```text
PATCH /rest/v1/payments?id=eq.f44f139c-676a-43bd-8cc7-2b894b1504ef
Тело: {"amount_cents":100}
Статус: 403
Ответ: {"code":"42501","details":null,"hint":null,"message":"Администратор меняет только статус платежа"}
```

Повторная оплата уже оплаченного:

```text
PATCH /rest/v1/payments?id=eq.55555555-5555-4555-8555-555555555555
Тело: {"status":"paid"}
Статус: 400
Ответ: {"code":"23514","details":null,"hint":null,"message":"Недопустимый переход статуса: paid → paid"}
```

Создание платежа администратором:

```text
POST /rest/v1/payments
Тело: {"account_id":"44444444-4444-4444-8444-444444444444","amount_cents":100,"comment":"Платёж от администратора"}
Статус: 403
Ответ: {"code":"42501","details":null,"hint":null,"message":"Создавать платежи может только турист"}
```

### 3.7. Уборка после проверок

Временный платёж удалён владельцем; оплаченный платёж 500 $ остался:

```text
DELETE /rest/v1/payments?id=eq.f44f139c-676a-43bd-8cc7-2b894b1504ef
Статус: 200
Ответ: [{"id":"f44f139c-676a-43bd-8cc7-2b894b1504ef","amount_cents":6000,"status":"pending","created_by":"a71a3b0b-a3fe-4ae1-bd91-0206f686e9ef"}]
```

```text
GET /rest/v1/payment_overview?select=id,amount_cents,status&order=created_at.desc
Статус: 200
Ответ: [{"id":"55555555-5555-4555-8555-555555555555","amount_cents":50000,"status":"paid"}]
```

## 4. Вывод

- Без входа данные не читаются: `401 permission denied` и на таблицу, и на представление.
- Прямой запрос с токеном туриста упирается в те же правила, что и интерфейс: сумма больше остатка, чужой счёт, статус `paid`, смена роли и правка оплаченного платежа отклоняются базой.
- Турист 2 не видит, не меняет и не удаляет платёж туриста 1: RLS возвращает 0 строк.
- Администратор видит платежи и профили только своего отеля и может менять только статус; создать платёж или изменить сумму он не может.
- Проверки живут в constraints и триггерах, поэтому обойти их сменой клиента, подменой запроса или отключением JavaScript нельзя.
