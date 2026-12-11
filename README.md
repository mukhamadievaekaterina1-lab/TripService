# KeyIn — счёт поездки и оплата остатка

Турист оплачивает остаток за номер со счёта поездки, администратор отеля подтверждает платёж. Продукт и ключевой сценарий — в [PRODUCT.md](PRODUCT.md), дизайн-система — в [DESIGN.md](DESIGN.md), журнал решений — в [DECISIONS.md](DECISIONS.md).

- Прод: https://trip-service-one.vercel.app
- Репозиторий: https://github.com/mukhamadievaekaterina1-lab/TripService

## Требования

- Node.js 24 LTS — диапазон зафиксирован в `package.json` (`"engines": { "node": ">=24 <25" }`) и `.nvmrc`;
- npm 11 (идёт с Node 24) и git;
- проект Supabase с применёнными миграциями — для экранов входа и платежей; публичные моки работают без него;
- Chromium для e2e ставится отдельно (см. «Проверки»).

PowerShell блокирует `npm.ps1` (ExecutionPolicy). В нём выполняйте `npm.cmd ...` или работайте в Git Bash.

## Установка

```text
git clone git@github.com:mukhamadievaekaterina1-lab/TripService.git
cd TripService
npm ci
```

`npm ci` ставит ровно версии из `package-lock.json` и не перезаписывает lock-файл. `npm install` для повторной установки не нужен.

Скопируйте имена переменных из `.env.example` в `.env.local` и заполните значения локально:

```text
cp .env.example .env.local        # Git Bash
Copy-Item .env.example .env.local # PowerShell
```

`.env.local` в `.gitignore` (правило `.env*`, исключение — `.env.example`). Значения ключей и паролей в репозиторий, чат и скриншоты не попадают.

## Запуск

```text
npm run dev     # http://localhost:3000, Next.js dev-сервер
npm run build   # production-сборка
npm start       # запуск собранного приложения на http://localhost:3000
```

Если порт 3000 занят: `npm run dev -- -p 3001`. Для `npm start` порт задаётся так: `npm start -- -p 3001`.

`next-env.d.ts` меняется сам: `npm run dev` прописывает типы из `.next/dev/`, `npm run build` — из `.next/`. Это не правка проекта — файл не добавляйте в коммит (`git checkout -- next-env.d.ts`).

## Проверки

| Команда | Что проверяет |
| --- | --- |
| `npm run typecheck` | типы, `tsc --noEmit` |
| `npm test` | юнит-тесты, Vitest один прогон |
| `npm run test:watch` | юнит-тесты в режиме наблюдения |
| `npx playwright install chromium` | ставит браузер для e2e — один раз на машину |
| `npm run test:e2e` | сценарные тесты Playwright; поднимает свой сервер на `127.0.0.1:3100` |
| `npm run build` | production-сборка |
| `npm run screenshots` | снимает 30 состояний экранов в `docs/screens/`; нужен запущенный `npm run dev` |

Полный локальный прогон перед сдачей:

```text
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

CI (`.github/workflows/ci.yml`) выполняет те же шаги на push и pull request. E2E поднимает отдельный сервер на 3100 и не мешает `npm run dev` на 3000.

Сценарные тесты входят под тестовыми пользователями и читают `E2E_*` из `.env.local` или `.env.e2e`. Без этих переменных (например, в CI) сценарные тесты помечаются `skipped`, а публичные проверки и smoke-тест выполняются. Перед прогоном демо-состояние возвращает `supabase/reset-demo.sql` (SQL Editor в Supabase).

## Переменные окружения

В таблице только имена. Значения хранятся локально в `.env.local` и в настройках Vercel; в репозитории и документации их нет.

| Переменная | Где нужна | Назначение |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | локально, Vercel (Production + Preview) | адрес проекта Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | локально, Vercel (Production + Preview) | публичный ключ Supabase для браузера и сервера |
| `NEXT_PUBLIC_SENTRY_DSN` | локально, Vercel (Production + Preview) | DSN приёмника ошибок, совместимого с Sentry (GlitchTip) |
| `ANTHROPIC_API_KEY` | локально, пара 9 | серверный ключ модели; в браузер не попадает |
| `ANTHROPIC_MODEL` | локально, пара 9 | идентификатор модели |
| `E2E_TOURIST_EMAIL` | локально, только тесты | email туриста 1 (`tourist1@keyin.test`) |
| `E2E_TOURIST_PASSWORD` | локально, только тесты | пароль туриста 1 |
| `E2E_TOURIST2_EMAIL` | локально, только тесты | email туриста 2 (`tourist2@keyin.test`) |
| `E2E_TOURIST2_PASSWORD` | локально, только тесты | пароль туриста 2 |
| `E2E_ADMIN_EMAIL` | локально, только тесты | email администратора (`admin@keyin.test`) |
| `E2E_ADMIN_PASSWORD` | локально, только тесты | пароль администратора |

`NEXT_PUBLIC_*` вшиваются в бандл на этапе сборки: после изменения этих переменных в Vercel нужен Redeploy без кеша. `ANTHROPIC_*` зарезервированы под пару 9 и в текущем коде не читаются.

## Supabase: миграции и тестовые данные

Проект Supabase: `hbksviujsyayrcannoui`. Схема — в `supabase/migrations/`, тестовые данные — в `supabase/seed.sql`, описание таблиц и RLS — в [docs/schema.md](docs/schema.md) и [docs/security.md](docs/security.md).

```text
npx --yes supabase login
npx --yes supabase link --project-ref hbksviujsyayrcannoui
npx --yes supabase migration list --remote
npx --yes supabase db push --remote
```

В CLI 3.6.0 `migration list` и `db push` по умолчанию целятся в локальную базу (`127.0.0.1:54322`). Флаг `--remote` обязателен, иначе команда падает с `ECONNREFUSED`, даже когда проект слинкован. Историю миграций при необходимости выравнивает `npx --yes supabase migration repair --status applied --remote <версии>`.

Тестовые пользователи создаются вручную в Supabase → Authentication → Users: `tourist1@keyin.test` (остаток 60 $), `tourist2@keyin.test` (120 $), `admin@keyin.test` (администратор Hilton). Пароли хранятся только локально.

## Маршруты

| Маршрут | Кто | Что делает |
| --- | --- | --- |
| `/` | все | главная на моках |
| `/account` | все | счёт поездки на моках |
| `/account/pay` | все | оплата остатка на моках |
| `/booking` | все | бронирование и штрих-код на моках |
| `/login` | все | вход по email и паролю |
| `/payments` | турист, администратор | турист видит свои платежи, администратор — платежи своего отеля |
| `/payments/new` | турист | создать платёж по остатку |
| `/payments/[id]/edit` | турист | изменить или удалить платёж в статусе «Ожидает» |
| `/api/health` | все | серверный маршрут для проверки Network |

Без входа `/payments` перенаправляет на `/login`. Роль берётся из `profiles.role`, а не из адреса. Выход — кнопка «Выйти» в шапке.

## Состояния экранов

Каждое состояние моков включается параметром адреса `?state=`. Без параметра экран показывает успех; у формы оплаты без параметра — сама форма.

| Экран | Состояния | Адрес включения |
| --- | --- | --- |
| Главная `/` | успех | `/` |
| | загрузка | `/?state=loading` |
| | пусто | `/?state=empty` |
| | ошибка | `/?state=error` |
| Счёт поездки `/account` | успех | `/account` |
| | загрузка | `/account?state=loading` |
| | пусто | `/account?state=empty` |
| | ошибка | `/account?state=error` |
| Оплата остатка `/account/pay` | форма (успех ввода) | `/account/pay` |
| | загрузка | `/account/pay?state=loading` |
| | ошибка отправки | `/account/pay?state=error` |
| | успех отправки | `/account/pay?state=success` |
| Бронирование `/booking` | успех | `/booking`, `/booking?paid=1` |
| | загрузка | `/booking?state=loading` |
| | пусто | `/booking?state=empty` |
| | ошибка | `/booking?state=error` |

Пустого состояния у оплаты нет по смыслу: экран всегда открывается для конкретного счёта. В пустоте и ошибке на каждом экране есть кнопка — «Повторить», «Открыть бронирование» или «Вернуться на главную».

Скриншоты всех состояний лежат в `docs/screens/`, имя — `<экран>-<состояние>-<ширина>.png`.

## Карта репозитория

- `app/` — маршруты App Router, серверные экшены и `/api/health`;
- `components/` — `AppShell`, `ActionTile`, карточки, состояния экранов; `components/ui` — мини-кит на Radix;
- `lib/` — Supabase-клиенты, платежи, моки и расчёты `lib/trip-account`;
- `supabase/` — миграции, seed и `reset-demo.sql`;
- `tests/unit`, `tests/e2e` — юнит- и сценарные проверки;
- `docs/` — acceptance, баги, безопасность, схема, спецификации и скриншоты;
- `PRODUCT.md`, `DESIGN.md`, `DECISIONS.md`, `CLAUDE.md` — продукт, дизайн, журнал решений и правила работы с кодом.

## Деплой и откат

Прод собирается Vercel из ветки `main` (проект `mukha711/trip-service`, домен `trip-service-one.vercel.app`). Настройки репозитория и домена — Vercel → Settings → Git / Domains. Переменные окружения заданы для Production и Preview; имена — в таблице выше.

Откат — Instant Rollback на предыдущий прод-деплой. На тарифе Hobby доступен только непосредственно предыдущий деплой. После отката автопродвижение новых сборок останавливается; снимается пунктом Promote у последнего деплоя (Vercel предупреждает: «This action will undo the current Instant Rollback»).

Мониторинг ошибок — Sentry SDK (`@sentry/nextjs`) с приёмником GlitchTip. Настройка разнесена по рантаймам: `instrumentation.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`, `instrumentation-client.ts`. Проверка захвата события описана в `DECISIONS.md`.

## Документы

- [PRODUCT.md](PRODUCT.md) — пользователь, сценарий, экраны;
- [DESIGN.md](DESIGN.md) — токены и правила дизайн-системы;
- [DECISIONS.md](DECISIONS.md) — журнал решений по контрольным точкам и откатам;
- [CLAUDE.md](CLAUDE.md) — правила работы агента и человека с кодом;
- [docs/acceptance.md](docs/acceptance.md) — критерии «Дано / Когда / Тогда»;
- [docs/bugs.md](docs/bugs.md) — журнал найденного бага и фикса;
- [docs/security.md](docs/security.md) — матрица доступа и проверки в обход интерфейса;
- [docs/schema.md](docs/schema.md) — таблицы, связи и RLS.

Не коммитьте реальные `.env`, ключи и тестовые пароли. `.env.example` содержит только имена переменных. Публикация репозитория на GitHub не заменяет деплой на Vercel.
