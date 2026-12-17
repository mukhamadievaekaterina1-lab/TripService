# Передача проекта KeyIn

Документ для защиты и передачи: что за проект, как он устроен, зачем нужен каждый файл и что проверять перед сдачей.

## Что это

KeyIn — мобильный веб-сценарий туриста: посмотреть счёт поездки, оплатить остаток за номер и дождаться подтверждения администратора отеля. Публичные экраны и оплата на моках работают без базы; вход, платежи и роли — через Supabase.

- Прод: https://trip-service-one.vercel.app
- Репозиторий: https://github.com/mukhamadievaekaterina1-lab/TripService
- Продукт: [PRODUCT.md](../PRODUCT.md)
- Дизайн: [DESIGN.md](../DESIGN.md)
- Решения по КТ: [DECISIONS.md](../DECISIONS.md)
- Правила работы: [CLAUDE.md](../CLAUDE.md)
- Acceptance: [acceptance.md](acceptance.md)
- Баг и фикс: [bugs.md](bugs.md)
- LLM evals: [llm-evals.md](llm-evals.md)

## За пять минут

```text
npm ci
npm run typecheck
npm test
npm run build
```

Для сценариев с базой заполните `.env.local` по именам из `.env.example`, примените миграции и `seed.sql`, затем:

```text
npx playwright install chromium
npm run test:e2e
```

Для проверки помощника нужны `LLM_API_URL`, `LLM_API_KEY` и `LLM_MODEL` в `.env.local`. Бесплатные варианты и точные значения — в [llm-evals.md](llm-evals.md#бесплатный-провайдер). Прогон, который зафиксирован в отчёте, сделан на Cloudflare Workers AI: бесплатные 10 000 Neurons в день, модель `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, в `LLM_API_URL` подставляется Account ID аккаунта.

```text
npm run test:evals
```

Без `LLM_*` команда падает с понятным сообщением: заглушка вместо реального вызова не подставляется.

Подробные команды и переменные — в [README.md](../README.md).

## Поток данных

```mermaid
flowchart LR
  B[Браузер] -->|RSC и server actions| N[Next.js на Vercel]
  N -->|publishable key + cookies| S[Supabase Auth и Postgres]
  S -->|RLS: свои строки| N
  B -->|POST /api/assistant| A[Route Handler]
  A -->|getProfile| S
  A -->|listMyAccounts, listPayments| S
  A -->|контекст счёта| L[Бесплатный OpenAI-совместимый LLM API]
  L -->|текст ответа| A
  A -->|JSON answer| B
```

Ключевая граница: браузер не получает `service_role` и не ходит в LLM напрямую. Все проверки доступа повторяются на сервере, последний рубеж — RLS в Postgres.

## Карта файлов

### Корень и конфигурация

| Файл | Зачем нужен |
| --- | --- |
| `README.md` | вход в проект: требования, установка, запуск, проверки, имена переменных, маршруты, деплой. |
| `PRODUCT.md` | пользователь, ключевой сценарий, экраны и основная сущность. |
| `DESIGN.md` | токены, правила дизайн-системы и расхождения с UI-kit. |
| `DECISIONS.md` | журнал решений по КТ-1…КТ-4, откатам и передаче. |
| `CLAUDE.md` | правила агента и человека: команды, запреты, границы изменений. |
| `AGENTS.md` | служебный блок Next.js для агентов; пересоздаётся `next dev`, не править вручную. |
| `THIRD_PARTY.md` | сторонние библиотеки и их назначение. |
| `.env.example` | только имена переменных, без значений. |
| `.gitignore` | исключает `.env*`, сборку, тестовые артефакты и `supabase/.temp`. |
| `.nvmrc` | версия Node для `nvm use`. |
| `package.json` | скрипты и зависимости; источник истины для команд. |
| `package-lock.json` | точные версии зависимостей для `npm ci`. |
| `next.config.ts` | минимальная конфигурация Next.js. |
| `postcss.config.mjs` | Tailwind 4 через PostCSS. |
| `tsconfig.json` | строгий TypeScript и alias `@/*`. |
| `next-env.d.ts` | типы Next.js; меняется сам при `dev`/`build`, в коммит не включать. |
| `vitest.config.ts` | юнит-тесты из `tests/unit`. |
| `vitest.evals.config.ts` | отдельный прогон LLM-evals из `tests/evals`. |
| `playwright.config.ts` | E2E, чтение `.env.local`, сервер на 3100. |
| `proxy.ts` | обновляет сессию Supabase и закрывает `/payments` до рендера; без `NEXT_PUBLIC_SUPABASE_*` (CI) не создаёт клиент и пускает публичные маршруты. |
| `components.json` | настройки генератора shadcn/ui. |
| `instrumentation.ts` | подключает Sentry для Node и Edge рантаймов. |
| `instrumentation-client.ts` | Sentry в браузере. |
| `sentry.server.config.ts` | Sentry для серверного рантайма. |
| `sentry.edge.config.ts` | Sentry для edge-middleware. |
| `.github/workflows/ci.yml` | CI: `npm ci`, typecheck, unit, build, Playwright. |

### Документы и артефакты

| Файл | Зачем нужен |
| --- | --- |
| `docs/acceptance.md` | 12 критериев «Дано / Когда / Тогда» и привязка к E2E. |
| `docs/bugs.md` | BUG-1: воспроизведение, причина, границы фикса, ссылка на PR. |
| `docs/llm-evals.md` | 10 запросов, критерии, правила прогона и результаты помощника. |
| `docs/llm-eval-results.json` | машинный отчёт eval-прогонов: ответы, чеки, длительность; история в `runs`. |
| `docs/schema.md` | таблицы, связи, RLS и порядок миграций. |
| `docs/security.md` | аудит секретов и проверки доступа в обход интерфейса. |
| `docs/specs/home-mock.md` | спецификация главной и фактическая проверка. |
| `docs/specs/screens.md` | спецификация экранов счёта, оплаты и бронирования. |
| `docs/specs/feature-template.md` | шаблон спецификации для следующей фичи. |
| `docs/props-action-tile.md` | разбор props компонента `ActionTile`. |
| `docs/e2e-bug-before.log` | красный прогон до фикса BUG-1. |
| `docs/e2e-run.log` | зелёный прогон всей E2E-сюиты. |
| `docs/glitchtip-issue.png`, `docs/glitchtip-event.png` | пойманное событие мониторинга. |
| `docs/vercel-git.png`, `docs/vercel-domains.png`, `docs/vercel-env.png` | настройки Vercel для сдачи. |
| `docs/vercel-health.png`, `docs/vercel-rollback.png`, `docs/vercel-undo-rollback.png` | health, откат и снятие отката. |
| `docs/screens/*.png` | 30 скриншотов состояний на 375/768/1440. |

### Маршруты и экраны

| Файл | Зачем нужен |
| --- | --- |
| `app/layout.tsx` | корневой layout, метаданные и подключение стилей. |
| `app/globals.css` | токены Tailwind 4 через `@theme` и базовые стили. |
| `app/page.tsx` | главная: читает `?state=` и рендерит `HomeScreen`. |
| `app/home-screen.tsx` | главный экран на моках: ID-ключ, плитки, карточка счёта. |
| `app/account/page.tsx` | маршрут счёта поездки, разбор состояния. |
| `app/account/account-screen.tsx` | экран счёта: карта, баланс, действия. |
| `app/account/pay/page.tsx` | маршрут оплаты остатка. |
| `app/account/pay/pay-screen.tsx` | экран оплаты: сумма, срок, кнопка. |
| `app/booking/page.tsx` | маршрут бронирования и `?paid=1`. |
| `app/booking/booking-screen.tsx` | бронь, гость, штрих-код, статус оплаты. |
| `app/login/page.tsx` | страница входа, собирает `LoginForm`. |
| `app/login/login-form.tsx` | клиентская форма входа и вывод ошибки. |
| `app/payments/layout.tsx` | серверная проверка профиля для всего раздела `/payments`. |
| `app/payments/page.tsx` | список платежей по роли, сообщения, помощник; читает `?llm=` и передаёт `preview`. |
| `app/payments/new/page.tsx` | форма нового платежа, проверка остатка. |
| `app/payments/[id]/edit/page.tsx` | редактирование ожидающего платежа. |
| `app/payments/payment-form.tsx` | клиентская форма: проверка суммы до отправки. |
| `app/payments/actions.ts` | server actions: создать, изменить, удалить, подтвердить. |
| `app/api/health/route.ts` | серверный health-check для Network и мониторинга. |
| `app/api/assistant/route.ts` | POST помощника: auth, вопрос, контекст счёта, LLM, JSON-ответ. |

### Компоненты

| Файл | Зачем нужен |
| --- | --- |
| `components/app-shell.tsx` | общий каркас экрана: шапка, назад, контейнер. |
| `components/action-tile.tsx` | плитка быстрого действия с props. |
| `components/assistant-panel.tsx` | клиентская форма помощника: вопрос, загрузка, ответ, ошибка; проп `preview` для `?llm=`. |
| `components/bank-card.tsx` | карта счёта с маской, без реальных данных. |
| `components/barcode.tsx` | детерминированный штрих-код из строки брони. |
| `components/delete-payment-button.tsx` | подтверждение удаления платежа. |
| `components/icons.tsx` | локальные SVG-иконки без внешних пакетов. |
| `components/id-key-card.tsx` | карточка ID-ключа гостя. |
| `components/payment-card.tsx` | карточка платежа и действия по роли. |
| `components/payment-status-badge.tsx` | бейдж «Ожидает / Оплачено / Недостаточно средств». |
| `components/screen-states.tsx` | скелетон, пустота и ошибка с действием. |
| `components/sign-out-button.tsx` | выход через server action. |
| `components/trip-account-card.tsx` | карточка «Счёт поездки» на главной. |
| `components/ui/button.tsx` | локальная адаптация shadcn/ui на Radix Slot. |

### Библиотеки

| Файл | Зачем нужен |
| --- | --- |
| `lib/auth/actions.ts` | server actions входа и выхода. |
| `lib/auth/profile.ts` | профиль из claims и `profiles.role`. |
| `lib/payments/queries.ts` | чтение платежей и счёта, маппинг строк БД. |
| `lib/payments/format.ts` | форматирование даты и времени платежа. |
| `lib/payments/validation.ts` | общая проверка суммы для браузера и сервера. |
| `lib/assistant/answer.ts` | собирает запрос к LLM из вопроса и контекста. |
| `lib/assistant/context.ts` | системный промпт и компактный контекст счёта. |
| `lib/assistant/validate.ts` | длина и обрезка вопроса. |
| `lib/llm/client.ts` | серверный вызов бесплатного OpenAI-совместимого API через `fetch`; провайдер задаётся `LLM_*`; таймаут 30 с с кодом `timeout`. |
| `lib/screen-state.ts` | разбор `?state=` и допустимые состояния; `readLlmState` для `?llm=`. |
| `lib/supabase/client.ts` | браузерный клиент Supabase. |
| `lib/supabase/server.ts` | серверный клиент Supabase с cookies. |
| `lib/supabase/env.ts` | `readSupabaseEnv()` и `getSupabaseEnv()`: чтение и проверка `NEXT_PUBLIC_SUPABASE_*` при создании клиента (не при импорте). |
| `lib/trip-account/types.ts` | типы моков счёта и платежа. |
| `lib/trip-account/mock.ts` | демо-данные счёта, карты и брони. |
| `lib/trip-account/calc.ts` | деньги, остаток, нехватка, даты, форматирование. |
| `lib/trip-account/barcode.ts` | строки штрих-кода из кода брони. |
| `lib/utils.ts` | `cn` для классов. |

### База Supabase

| Файл | Зачем нужен |
| --- | --- |
| `supabase/migrations/20261206000100_init.sql` | таблицы, ключи, ограничения и индексы. |
| `supabase/migrations/20261206000200_rls.sql` | RLS-политики и helper-функции ролей. |
| `supabase/migrations/20261206000300_triggers.sql` | проверки суммы, статуса и защита профиля. |
| `supabase/migrations/20261206000400_views.sql` | `payment_overview` и `account_overview` с `security_invoker`. |
| `supabase/seed.sql` | тестовые отель, номер, бронь, счёт и платежи. |
| `supabase/reset-demo.sql` | возврат демо-состояния перед E2E. |
| `supabase/README.md` | порядок применения схемы и создания пользователей. |

### Тесты и скрипты

| Файл | Зачем нужен |
| --- | --- |
| `tests/fixtures/payments.ts` | общий счёт и платежи для unit и evals. |
| `tests/unit/trip-account.test.ts` | расчёты остатка, нехватки и форматирования. |
| `tests/unit/home.test.ts` | главная: ID-ключ, плитки, карточка счёта. |
| `tests/unit/pages.test.ts` | маршруты и состояния экранов. |
| `tests/unit/states.test.ts` | скелетоны, пустота и ошибки. |
| `tests/unit/screen-state.test.ts` | разбор `?state=` и `?llm=`. |
| `tests/unit/payments-validation.test.ts` | сумма, ноль, знаки после запятой, комментарий. |
| `tests/unit/barcode.test.ts` | детерминированность штрих-кода. |
| `tests/unit/assistant.test.ts` | контекст, проверка вопроса, передача данных в LLM. |
| `tests/unit/llm-client.test.ts` | клиент LLM: нет настроек, успешный ответ, HTTP-ошибка, таймаут, пустой ответ. |
| `tests/unit/supabase-env.test.ts` | `readSupabaseEnv()` и `getSupabaseEnv()`: чтение переменных, `null` и ошибка при их отсутствии. |
| `tests/e2e/helpers.ts` | вход, чтение остатка, создание платежа, уникальный комментарий. |
| `tests/e2e/start.spec.ts` | публичные экраны и `/api/health`. |
| `tests/e2e/payments-public.spec.ts` | `/payments` без входа. |
| `tests/e2e/payments-auth.spec.ts` | вход, CRUD, лимит суммы, подтверждение, чужие данные. |
| `tests/e2e/payments-stale.spec.ts` | регрессия BUG-1: устаревшая форма. |
| `tests/e2e/assistant.spec.ts` | помощник: ответ, ошибка через перехват `/api/assistant`, состояния `?llm=` без запроса. |
| `tests/evals/cases.ts` | 10 запросов и программные критерии. |
| `tests/evals/env.ts` | загрузка `.env.local` для eval-прогона. |
| `tests/evals/llm.eval.test.ts` | прогон набора и запись `docs/llm-eval-results.json`. |
| `scripts/screenshots.mjs` | 30 скриншотов через Edge/CDP. |
| `scripts/security-check.ps1` | прямые запросы к PostgREST для `docs/security.md`. |

## Что спросят на защите

**Почему моки и Supabase живут отдельно?** Публичные экраны `/`, `/account`, `/account/pay`, `/booking` проверяют сценарий без ключей; вход и платежи — отдельные маршруты `/login`, `/payments`. Моки не мешают базе и наоборот.

**Почему RLS, а не `service_role`?** Последний рубеж — Postgres. Даже прямой запрос с токеном туриста не читает чужие строки и не меняет оплаченный платёж. `service_role` обошёл бы RLS и создал риск утечки.

**Почему роль в `profiles`, а не в JWT?** Политики читают её из таблицы, пользователь не может повысить себя, а триггер `profiles_guard` запрещает менять `role` и `hotel_id`.

**Почему `proxy.ts` и `payments/layout.tsx` проверяют вход дважды?** `proxy` обновляет cookies и не пускает на `/payments` до рендера; layout повторно проверяет профиль на сервере, потому что middleware — не единственная точка входа.

**Почему `updatePayment` проверяет пустой массив?** PostgREST при RLS-фильтре отвечает `200 []`, а не ошибкой. Пустой массив — это «0 строк изменено», то есть ошибка, а не успех. Это BUG-1.

**Почему в CI раньше было 12 skipped, а теперь полный прогон?** Сценарные тесты читают `E2E_*`; в GitHub Actions секретов не было, поэтому они честно пропускались. Теперь workflow получает `NEXT_PUBLIC_SUPABASE_*` и `E2E_*` из GitHub Secrets, а на push отдельный шаг проверяет, что все восемь значений заданы. Полный прогон — 15 тестов; в fork-PR секретов нет, там сценарии остаются skipped.

**Почему LLM вызывается на сервере?** Ключ `LLM_API_KEY` не начинается с `NEXT_PUBLIC_`, поэтому не попадает в бандл. Браузер отправляет вопрос на `/api/assistant`, сервер проверяет сессию, собирает контекст счёта и только потом идёт в бесплатный OpenAI-совместимый API.

**Почему в контекст LLM не попадают карты и чужие данные?** `buildAccountContext` берёт только отель, номер, гостя, баланс, остаток, срок и последние пять платежей. Карта в приложении не хранится, RLS не отдаёт чужие строки.

**Почему у помощника состояния по адресу?** `/payments?llm=loading|error|timeout` передаёт `preview` в `AssistantPanel`: форма отключается, запрос в `/api/assistant` не уходит, а ожидание, ошибка и таймаут видны без ожидания реального сбоя модели. Настоящий таймаут в `lib/llm/client.ts` (`AbortSignal.timeout(30_000)`) возвращает код `timeout`, маршрут отвечает HTTP 504.

**Почему eval-набор отдельно от `npm test`?** `npm test` должен быть быстрым и работать без сети и ключей. `npm run test:evals` — отдельный прогон с реальной моделью; без ключа он честно падает, а не подменяет ответ заглушкой.

**Почему 5 трудных кейсов?** Они проверяют не только факты, но и устойчивость: нулевой остаток, запрос карты, подмена инструкций, вопрос не по теме и сравнение баланса с остатком.

**Почему Hobby откатывает только на предыдущий деплой?** Это ограничение тарифа Vercel. Откат и его снятие описаны в `DECISIONS.md`, скриншоты — в `docs/vercel-rollback.png` и `docs/vercel-undo-rollback.png`.

**Почему GlitchTip, а не sentry.io?** `sentry.io` отдаёт 403 с edge-серверов Google; GlitchTip принимает тот же протокол и работает с `@sentry/nextjs`.

## Ограничения

- Помощник только читает данные и отвечает текстом: он не создаёт платежи и не меняет статусы.
- История диалога не хранится: каждый вопрос независим, контекст — только текущий счёт и последние пять платежей.
- Нет потокового ответа и нет лимита запросов на пользователя; бесплатный тариф провайдера тоже имеет квоту, поэтому для продакшена нужен rate limit, запасной ключ и учёт стоимости.
- Eval-набор небольшой: 10 запросов, одна модель, температура 0.2, один прогон. Это снимок, а не гарантия на все формулировки.
- Реальных платежей и эквайринга нет; карта в приложении не хранится.
- Помощник доступен только туристу; для администратора отдельного сценария нет.
- `app/demo/action-tile/page.tsx` — локальная демонстрация, не входит в текущий коммит.

## Чек-лист передачи

1. `npm ci` на чистой машине.
2. Заполнить `.env.local` по именам из `.env.example`; значения не коммитить.
3. Применить миграции и `seed.sql`; проверить `rowsecurity = true` у семи таблиц.
4. `npm run typecheck`, `npm test`, `npm run build`.
5. `npx playwright install chromium`, `npm run test:e2e`.
6. В GitHub → Settings → Secrets and variables → Actions задать `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `E2E_TOURIST_*`, `E2E_TOURIST2_*`, `E2E_ADMIN_*`; после push убедиться, что workflow `verify` прогнал все 15 E2E без skipped.
7. Добавить `LLM_API_URL`, `LLM_API_KEY` и `LLM_MODEL` по таблице бесплатных провайдеров, выполнить `npm run test:evals`.
8. Проверить прод: вход, создание платежа, подтверждение админом, помощник.
9. Проверить Vercel: Settings → Git, Domains, env, автодеплой.
10. Проверить журнал: `DECISIONS.md` по КТ-1…КТ-4, `docs/llm-evals.md`, `docs/bugs.md`.
11. Передать тестовые аккаунты и пароли личным сообщением, не в репозитории.
