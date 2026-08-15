-- EL MAPACHE FELIZ - schema base (raffles + tickets) con Realtime habilitado.

create extension if not exists "pgcrypto";

create type raffle_status as enum ('active', 'closed', 'settled');
create type ticket_status as enum ('available', 'reserved', 'sold');

create table if not exists raffles (
  id uuid primary key default gen_random_uuid(),
  onchain_id bigint unique,
  title text not null,
  ticket_price numeric(20, 6) not null check (ticket_price > 0),
  total_tickets integer not null check (total_tickets > 0),
  status raffle_status not null default 'active',
  winning_number integer,
  winner_address text,
  settle_transaction_hash text,
  external_lottery_name text not null,
  external_lottery_url text,
  draw_date timestamptz not null,
  contract_address text,
  chain_id integer,
  created_at timestamptz not null default now()
);

create table if not exists tickets (
  id uuid primary key default gen_random_uuid(),
  raffle_id uuid not null references raffles (id) on delete cascade,
  ticket_number integer not null check (ticket_number >= 0),
  owner_address text,
  transaction_hash text,
  status ticket_status not null default 'available',
  reserved_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (raffle_id, ticket_number)
);

create index if not exists tickets_raffle_status_idx on tickets (raffle_id, status);
create index if not exists tickets_owner_idx on tickets (lower(owner_address));
create index if not exists raffles_status_draw_date_idx on raffles (status, draw_date desc);

create or replace function set_updated_at() returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tickets_set_updated_at on tickets;
create trigger tickets_set_updated_at
before update on tickets
for each row execute function set_updated_at();

-- Solo las filas vendidas/reservadas se materializan; el resto de la cuadrícula
-- se considera 'available' en el frontend.
create or replace function seed_raffle_tickets(p_raffle_id uuid) returns void
language plpgsql
as $$
declare
  total integer;
begin
  select total_tickets into total from raffles where id = p_raffle_id;
  if total is null then
    raise exception 'raffle % not found', p_raffle_id;
  end if;

  insert into tickets (raffle_id, ticket_number, status)
  select p_raffle_id, generate_series(0, total - 1), 'available'
  on conflict (raffle_id, ticket_number) do nothing;
end;
$$;

-- Row Level Security: lectura pública, escritura solo con service role.
alter table raffles enable row level security;
alter table tickets enable row level security;

drop policy if exists "raffles are public" on raffles;
create policy "raffles are public" on raffles for select using (true);

drop policy if exists "tickets are public" on tickets;
create policy "tickets are public" on tickets for select using (true);

-- Realtime
alter publication supabase_realtime add table tickets;
alter publication supabase_realtime add table raffles;
alter table tickets replica identity full;
alter table raffles replica identity full;
