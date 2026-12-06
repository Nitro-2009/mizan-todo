-- Mizan ilovasi uchun Supabase ma'lumotlar bazasi jadvali
-- Ushbu kodni Supabase -> SQL Editor ga tashlab "Run" tugmasini bosing

create table if not exists public.mizan_user_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Row Level Security (Har bir foydalanuvchi faqat o'z ma'lumotini ko'radi va tahrirlaydi)
alter table public.mizan_user_states enable row level security;

create policy "Users can view their own state"
  on public.mizan_user_states
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own state"
  on public.mizan_user_states
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own state"
  on public.mizan_user_states
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
