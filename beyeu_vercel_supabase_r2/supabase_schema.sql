-- Chạy đoạn SQL này trong Supabase Dashboard -> SQL Editor -> New query -> Run

create table if not exists public.beyeu_store (
  id text primary key,
  updated_at bigint not null default 0,
  site_config jsonb not null default '{}'::jsonb,
  products jsonb not null default '[]'::jsonb,
  orders jsonb not null default '[]'::jsonb,
  customers jsonb not null default '[]'::jsonb,
  admin_pass_hash text not null default '',
  reviews jsonb not null default '{}'::jsonb
);

alter table public.beyeu_store enable row level security;

drop policy if exists "Allow public read write beyeu_store" on public.beyeu_store;
create policy "Allow public read write beyeu_store"
  on public.beyeu_store for all
  using (true)
  with check (true);

-- Bật đồng bộ thời gian thực (Realtime) cho bảng beyeu_store
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'beyeu_store'
  ) then
    alter publication supabase_realtime add table public.beyeu_store;
  end if;
end $$;
