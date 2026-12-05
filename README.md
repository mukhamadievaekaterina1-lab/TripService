# Стартовый проект · Техническая грамотность

Это содержимое GitHub template для индивидуального проекта по силлабусу. Работает без базы и ключей. Здесь намеренно нет готовой фичи, авторизации и LLM: их вы создаёте на занятиях.

## Первые пять минут
Node 24 LTS и git. Нажмите Use this template → создайте свой репозиторий. Склонируйте его, перейдите в папку:

```text
npm ci
npm run dev
```

Откройте адрес из терминала (обычно http://localhost:3000). PowerShell: при блокировке npm.ps1 используйте npm.cmd. Для Git откройте второй терминал. Измените заголовок в app/page.tsx и цвет --color-primary в app/globals.css руками.

## Локальный запуск: шаги, которых не хватило

Проверено при первом запуске проекта KeyIn (Windows 11, Git Bash UCRT64, npm 11).

1. **Версия Node.** В шаблоне сказано «Node 24 LTS», но не уточнено, что диапазон зафиксирован: в package.json `"engines": { "node": ">=24 <25" }`, в .nvmrc — `24`. Проверено на Node 26.13.1: `npm ci` выдаёт предупреждение `EBADENGINE`, но установка, `npm run typecheck`, `npm test` и `npm run build` проходят. Чтобы убрать предупреждение, поставьте Node 24 LTS (nodejs.org или `nvm install 24 && nvm use 24`), но проект работает и на 26.
2. **`npm ci`, а не `npm install`.** package-lock.json фиксирует версии; `npm ci` ставит ровно их и не перезаписывает lock-файл.
3. **PowerShell блокирует `npm.ps1`** (ExecutionPolicy). Запускайте `npm.cmd ...` или работайте в Git Bash.
4. **Браузер для e2e ставится отдельно:** `npx playwright install chromium`. Без этого `npm run test:e2e` падает с требованием установить браузер.
5. **Порты.** `npm run dev` занимает 3000, `npm run test:e2e` поднимает свой сервер на 3100. Если 3000 занят: `npm run dev -- -p 3001`.
6. **`next-env.d.ts` меняется сам.** `npm run dev` прописывает в него типы из `.next/dev/`, `npm run build` — из `.next/`. Это не ваша правка: не добавляйте файл в коммит (`git checkout -- next-env.d.ts`).

## Проверки
```text
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

CI запускает эти же проверки на push/PR. E2E поднимает свой сервер на 3100. Smoke-тест — пример инструмента, не закрывает будущий сценарий КТ-4.

## Состояния экранов
Каждое состояние включается параметром адреса `?state=`. Без параметра экран показывает успех; у формы оплаты без параметра — сама форма.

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

Пустого состояния у оплаты нет по смыслу: экран всегда открывается для конкретного счёта. Если платить нечего, счёт показывает `?state=empty` и не ведёт на оплату. В пустоте и ошибке на каждом экране есть кнопка — «Повторить», «Открыть бронирование» или «Вернуться на главную».

Скриншоты всех состояний лежат в `docs/screens/`, имя — `<экран>-<состояние>-<ширина>.png`. Переснять: `npm run dev` в одном окне терминала и `npm run screenshots` в другом.

## Карта
- app/page.tsx — старт; app/api/health/route.ts — серверный маршрут для Network.
- components/action-tile.tsx — плитка быстрого действия с props (МЗ-2), не button.tsx.
- components/ui/button.tsx — локальная адаптация shadcn/ui на Radix с asChild.
- app/globals.css — токены Tailwind 4 через @theme.
- PRODUCT.md, CLAUDE.md, DESIGN.md, DECISIONS.md — заполнить под свой продукт.
- tests/unit и tests/e2e, .github/workflows/ci.yml — работающие примеры проверок.
- docs и supabase/migrations — заготовки следующей работы.

## Путь по курсу
Пара 1: запуск и PRODUCT. Пара 2: свои правила, спецификация/план/фича/коммит, git revert и решения. Пары 3–4: экраны и свой UI-kit. Пары 5–6: схема, CRUD, роли, RLS, аудит. Пары 7–8: сценарные тесты, PR, деплой/откат/мониторинг. Пары 9–10: LLM/evals и передача.

Не коммитить реальные .env, ключи и тестовые пароли. .env.example содержит только имена. Публикация репозитория на GitHub не заменяет деплой на Vercel. Баллы и сроки — по выданному силлабусу.
