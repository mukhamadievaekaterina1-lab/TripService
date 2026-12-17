# KeyIn — счёт поездки и оплата остатка

Турист оплачивает остаток за номер со счёта поездки, администратор отеля подтверждает платёж. На странице платежей туристу доступен помощник по счёту: он отвечает на вопросы об остатке, сроке и статусе платежа по данным счёта. Модель вызывается только с сервера, ключ в браузер не попадает.

Продукт и ключевой сценарий — в [PRODUCT.md](PRODUCT.md), дизайн-система — в [DESIGN.md](DESIGN.md), журнал решений — в [DECISIONS.md](DECISIONS.md), карта файлов и вопросы защиты — в [docs/handover.md](docs/handover.md).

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
| `npm run test:evals` | LLM-evals: 10 запросов к реальной модели, нужны `LLM_*`; не входит в `npm test` и CI |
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

Если заполнены `LLM_*`, отдельно прогоняется тест-набор помощника:

```text
npm run test:evals
```

Его результаты пишутся в `docs/llm-eval-results.json`, а разбор — в [docs/llm-evals.md](docs/llm-evals.md). В `npm test` и CI этот прогон не входит: он ходит в реальную модель и требует ключ.

CI (`.github/workflows/ci.yml`) выполняет те же шаги на push и pull request. E2E поднимает отдельный сервер на 3100 и не мешает `npm run dev` на 3000.

Сценарные тесты входят под тестовыми пользователями и читают `E2E_*` из `.env.local` или `.env.e2e`. Для полного прогона в GitHub Actions те же значения и `NEXT_PUBLIC_SUPABASE_*` заданы в **Settings → Secrets and variables → Actions** (имена: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `E2E_TOURIST_*`, `E2E_TOURIST2_*`, `E2E_ADMIN_*`). На push workflow проверяет, что все восемь секретов заданы, и не даёт молча пропустить сценарии. В fork-PR секретов нет — сценарные тесты помечаются `skipped`, публичные проверки и smoke-тест выполняются. Перед прогоном демо-состояние возвращает `supabase/reset-demo.sql`:

```text
npx --yes supabase db query --remote --file supabase/reset-demo.sql --yes
```

Ту же команду можно выполнить в SQL Editor в Supabase. После прогона её стоит повторить, потому что сценарий подтверждения платежа уменьшает остаток на 0,01 $.

## Переменные окружения

В таблице только имена. Значения хранятся локально в `.env.local` и в настройках Vercel; в репозитории и документации их нет.

| Переменная | Где нужна | Назначение |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | локально, Vercel (Production + Preview) | адрес проекта Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | локально, Vercel (Production + Preview) | публичный ключ Supabase для браузера и сервера |
| `NEXT_PUBLIC_SENTRY_DSN` | локально, Vercel (Production + Preview) | DSN приёмника ошибок, совместимого с Sentry (GlitchTip) |
| `LLM_API_URL` | локально; Vercel — чтобы помощник работал в проде | полный адрес OpenAI-совместимого `chat/completions` |
| `LLM_API_KEY` | локально; Vercel — чтобы помощник работал в проде | серверный ключ бесплатного провайдера; в браузер не попадает |
| `LLM_MODEL` | локально; Vercel — чтобы помощник работал в проде | идентификатор модели из каталога провайдера |
| `E2E_TOURIST_EMAIL` | локально, только тесты | email туриста 1 (`tourist1@keyin.test`) |
| `E2E_TOURIST_PASSWORD` | локально, только тесты | пароль туриста 1 |
| `E2E_TOURIST2_EMAIL` | локально, только тесты | email туриста 2 (`tourist2@keyin.test`) |
| `E2E_TOURIST2_PASSWORD` | локально, только тесты | пароль туриста 2 |
| `E2E_ADMIN_EMAIL` | локально, только тесты | email администратора (`admin@keyin.test`) |
| `E2E_ADMIN_PASSWORD` | локально, только тесты | пароль администратора |

`NEXT_PUBLIC_*` вшиваются в бандл на этапе сборки: после изменения этих переменных в Vercel нужен Redeploy без кеша. `LLM_*` читаются только на сервере (`lib/llm/client.ts`) и без префикса `NEXT_PUBLIC_` не попадают в браузерный бандл. Без них страница платежей работает, а помощник отвечает понятной ошибкой «Помощник не настроен». Production-сборка без `NEXT_PUBLIC_SUPABASE_*` проходит (как в CI): публичные экраны и `/api/health` работают, `/payments` перенаправляет на `/login`, а вход без переменных показывает понятную ошибку. Бесплатные варианты провайдера и точные значения `LLM_*` — в [docs/llm-evals.md](docs/llm-evals.md#бесплатный-провайдер).

## Supabase: подъём на своём проекте

Для проверки и записи демо база поднимается на **своём временном проекте** Supabase — доступ к прод-проекту автора не нужен. Схема лежит в `supabase/migrations/`, тестовые данные — в `supabase/seed.sql`, описание таблиц и RLS — в [docs/schema.md](docs/schema.md) и [docs/security.md](docs/security.md).

1. **Создайте проект.** Откройте https://supabase.com/dashboard → **New project** → задайте название и пароль базы, выберите регион и дождитесь статуса Active. `ref` проекта виден в адресе панели: `https://supabase.com/dashboard/project/<ref>` (или Project Settings → General → Reference ID).
2. **Пропишите ключи в `.env.local`.** Project Settings → API (Data API): скопируйте **Project URL** и **publishable key** (начинается с `sb_publishable_`; секретный `service_role` не нужен) и заполните имена из `.env.example`:
   ```text
   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
3. **Примените миграции к своему проекту.**
   ```text
   npx --yes supabase login
   npx --yes supabase link --project-ref <свой-ref>
   npx --yes supabase migration list --remote
   npx --yes supabase db push --remote
   ```
   `migration list --remote` покажет четыре версии из `supabase/migrations/` в колонке Local; после `db push` они появятся и в Remote. В CLI 3.6.0 `migration list` и `db push` по умолчанию целятся в локальную базу (`127.0.0.1:54322`), поэтому флаг `--remote` обязателен — иначе `ECONNREFUSED`, даже когда проект слинкован. Если схему ранее применяли через SQL Editor и история пуста, её выравнивает `npx --yes supabase migration repair --status applied --remote <версии>`.
4. **Создайте трёх тестовых пользователей.** Dashboard → Authentication → Users → **Add user** → **Create new user**: `tourist1@keyin.test`, `tourist2@keyin.test`, `admin@keyin.test`. Пароли придумайте свои (минимум 6 символов) и храните только локально. Включите **Auto Confirm User**, иначе вход не сработает: письмо на домен `.test` не дойдёт. Триггер `handle_new_user` создаст профили с ролью `tourist`.
5. **Загрузите тестовые данные.** Dashboard → SQL Editor → New query → вставьте содержимое `supabase/seed.sql` → **Run**. Либо из терминала в слинкованном проекте:
   ```text
   npx --yes supabase db query --remote --file supabase/seed.sql --yes
   ```
   `seed.sql` падает с понятным сообщением, если кого-то из трёх пользователей нет. Он заполняет отель Hilton, номер 711, бронь, счёт, платёж 500 $ и назначает `admin@keyin.test` администратором отеля. Остатки после seed: у `tourist1@keyin.test` — 60 $, у `tourist2@keyin.test` — 120 $.
6. **Запустите и войдите.** `npm run dev` → http://localhost:3000/login → `tourist1@keyin.test` со своим паролем → на `/payments` видны остаток 60 $ и платежи; `admin@keyin.test` видит платежи гостей Hilton. Для живого ответа помощника добавьте `LLM_*` по [docs/llm-evals.md](docs/llm-evals.md#бесплатный-провайдер); превью-состояния `?llm=` работают и без ключа.
7. **Для e2e** впишите те же email и пароли в `.env.local` в переменные `E2E_*` (имена — в таблице выше). Демо-состояние возвращает `supabase/reset-demo.sql` через SQL Editor или `npx --yes supabase db query --remote --file supabase/reset-demo.sql --yes` после `link`.

Прод-стенд использует отдельный проект Supabase автора; его URL, ключ и `LLM_*` заданы в Vercel → Environment Variables и локальном `.env.local`, в репозиторий не коммитятся.

## Маршруты

| Маршрут | Кто | Что делает |
| --- | --- | --- |
| `/` | все | главная на моках |
| `/account` | все | счёт поездки на моках |
| `/account/pay` | все | оплата остатка на моках |
| `/booking` | все | бронирование и штрих-код на моках |
| `/login` | все | вход по email и паролю |
| `/payments` | турист, администратор | турист видит свои платежи и помощника (`?llm=` — состояния помощника), администратор — платежи своего отеля |
| `/payments/new` | турист | создать платёж по остатку |
| `/payments/[id]/edit` | турист | изменить или удалить платёж в статусе «Ожидает» |
| `/api/health` | все | серверный маршрут для проверки Network |
| `/api/assistant` | турист | POST помощника: вопрос по счёту, ответ модели; только чтение |

Без входа `/payments` перенаправляет на `/login`. Роль берётся из `profiles.role`, а не из адреса. Выход — кнопка «Выйти» в шапке.

## Состояния экранов

Каждое состояние моков включается параметром адреса `?state=`. Без параметра экран показывает успех; у формы оплаты без параметра — сама форма. У помощника на `/payments` свои превью-состояния по параметру `?llm=` — они показывают панель без вызова модели.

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
| Помощник на `/payments` | ожидание | `/payments?llm=loading` |
| | ошибка | `/payments?llm=error` |
| | таймаут | `/payments?llm=timeout` |

Пустого состояния у оплаты нет по смыслу: экран всегда открывается для конкретного счёта. В пустоте и ошибке на каждом экране есть кнопка — «Повторить», «Открыть бронирование» или «Вернуться на главную».

Состояния помощника видны вошедшему туристу, у которого есть счёт (панель показывается только тогда). В режиме `?llm=` форма отключена и запрос в `/api/assistant` не уходит: `loading` показывает «Спрашиваем…» и статус «Помощник готовит ответ…», `error` — ошибку сервера, `timeout` — сообщение «Сервис модели не ответил вовремя. Попробуйте ещё раз.». Без параметра панель работает обычно; реальный таймаут запроса к модели (`AbortSignal.timeout(30_000)` в `lib/llm/client.ts`) возвращает код `timeout` и HTTP 504.

Скриншоты состояний моков лежат в `docs/screens/`, имя — `<экран>-<состояние>-<ширина>.png`.

## Карта репозитория

- `app/` — маршруты App Router, серверные экшены, `/api/health` и `/api/assistant`;
- `components/` — `AppShell`, `ActionTile`, карточки, помощник, состояния экранов; `components/ui` — мини-кит на Radix;
- `lib/` — Supabase-клиенты, платежи, моки, расчёты `lib/trip-account`, контекст помощника и клиент LLM;
- `supabase/` — миграции, seed и `reset-demo.sql`;
- `tests/unit`, `tests/e2e`, `tests/evals` — юнит-проверки, сценарии Playwright и набор LLM-evals;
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
- [docs/schema.md](docs/schema.md) — таблицы, связи и RLS;
- [docs/llm-evals.md](docs/llm-evals.md) — 10 запросов к помощнику, критерии и результаты;
- [docs/handover.md](docs/handover.md) — карта файлов, поток данных, вопросы защиты и чек-лист передачи.

Не коммитьте реальные `.env`, ключи и тестовые пароли. `.env.example` содержит только имена переменных. Публикация репозитория на GitHub не заменяет деплой на Vercel.
