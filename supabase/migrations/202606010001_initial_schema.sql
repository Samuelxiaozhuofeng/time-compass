create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  timezone text not null default 'Asia/Shanghai',
  created_at timestamptz not null default now()
);

create table public.llm_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  api_base_url text not null,
  api_key_encrypted text not null,
  model text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create table public.category_nodes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.category_nodes(id) on delete set null,
  name text not null,
  level int not null,
  status text not null check (status in ('system', 'pending', 'active', 'dormant', 'merged')),
  is_primary_work boolean not null default false,
  merged_into_node_id uuid references public.category_nodes(id),
  first_activity_at timestamptz,
  last_activity_at timestamptz,
  total_exp numeric not null default 0,
  peak_exp numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, parent_id, name)
);

create table public.log_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  raw_text text not null,
  analysis_status text not null check (analysis_status in ('pending', 'succeeded', 'failed')),
  analysis_error text,
  llm_raw_response jsonb,
  created_at timestamptz not null default now()
);

create table public.atomic_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_entry_id uuid not null references public.log_entries(id) on delete cascade,
  primary_category_node_id uuid not null references public.category_nodes(id),
  activity_description text not null,
  minutes numeric not null check (minutes > 0),
  minutes_estimation_type text not null check (minutes_estimation_type in ('explicit', 'inferred')),
  quality text not null check (quality in ('deep', 'normal', 'fragmented', 'passive')),
  quality_multiplier numeric not null,
  exp_awarded numeric not null,
  confidence numeric not null check (confidence >= 0 and confidence <= 1),
  activity_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.activity_tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  atomic_activity_id uuid not null references public.atomic_activities(id) on delete cascade,
  tag text not null,
  created_at timestamptz not null default now(),
  unique (atomic_activity_id, tag)
);

create table public.exp_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category_node_id uuid not null references public.category_nodes(id) on delete cascade,
  date date not null,
  exp_gained numeric not null default 0,
  exp_decayed numeric not null default 0,
  net_exp numeric not null,
  created_at timestamptz not null default now(),
  unique (user_id, category_node_id, date)
);

create table public.category_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_node_id uuid references public.category_nodes(id) on delete set null,
  target_node_id uuid references public.category_nodes(id) on delete set null,
  pattern text not null,
  created_at timestamptz not null default now()
);

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_type text not null,
  category_node_id uuid references public.category_nodes(id) on delete set null,
  triggered_at timestamptz not null default now(),
  description text not null
);

create table public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  week_start date not null,
  week_end date not null,
  report_json jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, week_start)
);

alter table public.profiles enable row level security;
alter table public.llm_settings enable row level security;
alter table public.category_nodes enable row level security;
alter table public.log_entries enable row level security;
alter table public.atomic_activities enable row level security;
alter table public.activity_tags enable row level security;
alter table public.exp_history enable row level security;
alter table public.category_preferences enable row level security;
alter table public.achievements enable row level security;
alter table public.weekly_reports enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "llm_settings_all_own" on public.llm_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "category_nodes_all_own" on public.category_nodes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "log_entries_all_own" on public.log_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "atomic_activities_all_own" on public.atomic_activities
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "activity_tags_all_own" on public.activity_tags
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "exp_history_all_own" on public.exp_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "category_preferences_all_own" on public.category_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "achievements_all_own" on public.achievements
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "weekly_reports_all_own" on public.weekly_reports
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  root_id uuid;
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);

  insert into public.category_nodes (user_id, name, level, status)
  values (new.id, '根', 0, 'system')
  returning id into root_id;

  insert into public.category_nodes (user_id, parent_id, name, level, status)
  values
    (new.id, root_id, '工作', 1, 'system'),
    (new.id, root_id, '学习', 1, 'system'),
    (new.id, root_id, '生活', 1, 'system'),
    (new.id, root_id, '健康', 1, 'system');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
