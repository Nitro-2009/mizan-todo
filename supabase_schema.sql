-- =====================================================================
-- Mizan ilovasi uchun Supabase ma'lumotlar bazasi
-- Supabase → SQL Editor ga tashlab "Run" tugmasini bosing.
-- (Qayta ishga tushirish xavfsiz — mavjud jadvallar o'chirilmaydi)
-- =====================================================================

-- 1) Bulutli sinxronizatsiya (akkaunt bilan kirganda) ----------------
create table if not exists public.mizan_user_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.mizan_user_states enable row level security;

drop policy if exists "Users can view their own state" on public.mizan_user_states;
create policy "Users can view their own state"
  on public.mizan_user_states for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own state" on public.mizan_user_states;
create policy "Users can insert their own state"
  on public.mizan_user_states for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own state" on public.mizan_user_states;
create policy "Users can update their own state"
  on public.mizan_user_states for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Ba'zi loyihalarda jadvallarga ruxsat avtomatik berilmaydi — aniq beramiz
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update on public.mizan_user_states to authenticated;
grant all on public.mizan_user_states to service_role;

-- 2) Fon bildirishnomalari (Web Push) ---------------------------------
-- Bu jadvallarga faqat "mizan-push" Edge Function (service role) kiradi,
-- shuning uchun RLS yoqilgan va hech qanday ochiq policy yo'q.
create table if not exists public.mizan_push_devices (
  endpoint text primary key,
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.mizan_push_queue (
  endpoint text not null references public.mizan_push_devices(endpoint) on delete cascade,
  reminder_id text not null,
  fire_at timestamptz not null,
  payload jsonb not null,
  sent_at timestamptz,
  primary key (endpoint, reminder_id)
);

create index if not exists mizan_push_queue_due_idx
  on public.mizan_push_queue (fire_at)
  where sent_at is null;

alter table public.mizan_push_devices enable row level security;
alter table public.mizan_push_queue enable row level security;

grant all on public.mizan_push_devices to service_role;
grant all on public.mizan_push_queue to service_role;

-- 3) Har daqiqada vaqti kelgan eslatmalarni yuborish (pg_cron + pg_net) --
-- Quyidagi 3 qiymatni o'zingiznikiga almashtiring:
--   YOUR_PROJECT_REF  — Supabase loyiha ID (https://YOUR_PROJECT_REF.supabase.co)
--   YOUR_ANON_KEY     — Project Settings → API → anon / publishable key
--   YOUR_CRON_SECRET  — o'zingiz o'ylab topgan uzun maxfiy so'z (Edge Function secret bilan bir xil)
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('mizan-push-dispatch')
where exists (select 1 from cron.job where jobname = 'mizan-push-dispatch');

select cron.schedule(
  'mizan-push-dispatch',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/mizan-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer YOUR_ANON_KEY',
      'apikey', 'YOUR_ANON_KEY',
      'x-cron-secret', 'YOUR_CRON_SECRET'
    ),
    body := '{"action":"dispatch"}'::jsonb
  );
  $$
);
