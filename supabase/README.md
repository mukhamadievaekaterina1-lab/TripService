# Supabase — база KeyIn

Схема под основную сущность «платёж по остатку»: `supabase/migrations/`, тестовые данные — `supabase/seed.sql`, описание таблиц и RLS — `docs/schema.md`.

Пошаговая инструкция подъёма на своём временном проекте через Supabase CLI (`link`, `db push --remote`) — в [README.md](../README.md#supabase-подъём-на-своём-проекте). Ниже — тот же порядок через SQL Editor.

## Порядок запуска

1. Создать проект Supabase.
2. В `.env.local` положить (в репозиторий не коммитить):
   ```text
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
3. В SQL Editor выполнить миграции по порядку (или применить их из CLI: `npx --yes supabase link --project-ref <свой-ref>`, затем `npx --yes supabase db push --remote`):
   - `20261206000100_init.sql`
   - `20261206000200_rls.sql`
   - `20261206000300_triggers.sql`
   - `20261206000400_views.sql`
4. В Authentication → Users → Add user → Create new user создать (включить **Auto Confirm User**):
   - `tourist1@keyin.test` — с платежами;
   - `tourist2@keyin.test` — без платежей;
   - `admin@keyin.test` — администратор отеля.
   Пароли придумать свои, в репозиторий не добавлять.
5. В SQL Editor выполнить `seed.sql` (или `npx --yes supabase db query --remote --file supabase/seed.sql --yes` в слинкованном проекте).

`seed.sql` проверяет, что все три пользователя существуют, и падает с понятным сообщением, если кого-то нет.

## Проверка

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
```

У всех семи таблиц должно быть `rowsecurity = true`. Ответы прямых запросов к API — в `docs/security.md`.
