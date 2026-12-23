-- Jalankan di SQL Editor pada proyek Supabase khusus Dimsum 88@.
create table if not exists public.dimsum_store (
 id int primary key check (id = 1),
 revision bigint not null default 0,
 products jsonb,
 orders jsonb not null default '[]'::jsonb
);
alter table public.dimsum_store enable row level security;
revoke all on public.dimsum_store from anon, authenticated, public;
grant select, update on public.dimsum_store to service_role;
insert into public.dimsum_store(id) values (1) on conflict do nothing;
