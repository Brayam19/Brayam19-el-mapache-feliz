import type { RaffleRow, TicketRow } from "@/lib/supabase/types";

const DEMO_ADDRESSES = [
  "0x8f2a5C3b1D4e6F7a8B9c0D1e2F3a4B5c6D7e8F90",
  "0x12aA9E4d7f9c2b3F5D6a7B8c9D0e1F2a3B4c5B4c",
  "0xA1b2C3d4E5f6071829304a5B6c7D8e9F0a1B2C3d",
];

function inDays(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

export const demoActiveRaffle: RaffleRow = {
  id: "demo-active-raffle",
  onchain_id: 1,
  title: "Gran Pozo USDT",
  ticket_price: 1,
  total_tickets: 1000,
  status: "active",
  winning_number: null,
  winner_address: null,
  settle_transaction_hash: null,
  external_lottery_name: "Lotería Nacional de Panamá",
  external_lottery_url: "https://www.lnb.gob.pa/resultados",
  draw_date: inDays(3),
  contract_address: null,
  chain_id: 97,
  created_at: inDays(-4),
};

export const demoTickets: TicketRow[] = [7, 42, 128, 256, 333, 480, 512, 777, 888, 999].map((ticketNumber, index) => ({
  id: `demo-ticket-${ticketNumber}`,
  raffle_id: demoActiveRaffle.id,
  ticket_number: ticketNumber,
  owner_address: DEMO_ADDRESSES[index % DEMO_ADDRESSES.length],
  transaction_hash: `0x${(index + 1).toString(16).padStart(64, "0")}`,
  status: index % 5 === 0 ? "reserved" : "sold",
  reserved_until: null,
  created_at: inDays(-1),
  updated_at: inDays(-1),
}));

export const demoPastRaffles: RaffleRow[] = [
  {
    ...demoActiveRaffle,
    id: "demo-past-1",
    onchain_id: 0,
    title: "Gran Pozo USDT #0",
    status: "settled",
    winning_number: 482,
    winner_address: DEMO_ADDRESSES[1],
    settle_transaction_hash: `0x${"9f".repeat(32)}`,
    draw_date: inDays(-4),
  },
  {
    ...demoActiveRaffle,
    id: "demo-past-2",
    onchain_id: -1,
    title: "Pozo Mapache Navideño",
    status: "settled",
    ticket_price: 2,
    winning_number: 117,
    winner_address: DEMO_ADDRESSES[2],
    settle_transaction_hash: `0x${"3c".repeat(32)}`,
    draw_date: inDays(-18),
  },
];
