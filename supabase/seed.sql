-- Datos de ejemplo para desarrollo local.
insert into raffles (
  onchain_id, title, ticket_price, total_tickets, status,
  external_lottery_name, external_lottery_url, draw_date, chain_id
)
values (
  1,
  'Gran Pozo USDT',
  1.000000,
  1000,
  'active',
  'Lotería Nacional de Panamá',
  'https://www.lnb.gob.pa/resultados',
  now() + interval '3 days',
  97
)
on conflict (onchain_id) do nothing;

insert into raffles (
  onchain_id, title, ticket_price, total_tickets, status, winning_number,
  winner_address, settle_transaction_hash, external_lottery_name,
  external_lottery_url, draw_date, chain_id
)
values (
  0,
  'Gran Pozo USDT #0',
  1.000000,
  1000,
  'settled',
  482,
  '0x12aA9E4d7f9c2b3F5D6a7B8c9D0e1F2a3B4c5B4c',
  '0x9f2c1b4d3e5a6f7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b',
  'Lotería Nacional de Panamá',
  'https://www.lnb.gob.pa/resultados',
  now() - interval '4 days',
  97
)
on conflict (onchain_id) do nothing;
