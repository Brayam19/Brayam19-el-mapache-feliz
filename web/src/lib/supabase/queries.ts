import { createClient } from "@supabase/supabase-js";

import { demoActiveRaffle, demoPastRaffles, demoTickets } from "@/lib/demo-data";

import type { Database, RaffleRow, TicketRow } from "./types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export interface RaffleBoardData {
  raffle: RaffleRow | null;
  tickets: TicketRow[];
  pastRaffles: RaffleRow[];
  /** True when the data comes from the local demo fixtures instead of Supabase. */
  isDemo: boolean;
}

function serverClient() {
  if (!supabaseUrl || !supabaseAnonKey) return null;
  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });
}

const demoData: RaffleBoardData = {
  raffle: demoActiveRaffle,
  tickets: demoTickets,
  pastRaffles: demoPastRaffles,
  isDemo: true,
};

export async function getRaffleBoardData(): Promise<RaffleBoardData> {
  const supabase = serverClient();
  if (!supabase) return demoData;

  const [{ data: activeRaffles, error: raffleError }, { data: pastRaffles }] = await Promise.all([
    supabase.from("raffles").select("*").eq("status", "active").order("draw_date").limit(1),
    supabase.from("raffles").select("*").eq("status", "settled").order("draw_date", { ascending: false }).limit(20),
  ]);

  if (raffleError) {
    console.error("Supabase raffles query failed, falling back to demo data", raffleError);
    return demoData;
  }

  const raffle = activeRaffles?.[0] ?? null;
  if (!raffle) {
    return { raffle: null, tickets: [], pastRaffles: pastRaffles ?? [], isDemo: false };
  }

  const { data: tickets, error: ticketsError } = await supabase
    .from("tickets")
    .select("*")
    .eq("raffle_id", raffle.id)
    .neq("status", "available");

  if (ticketsError) {
    console.error("Supabase tickets query failed", ticketsError);
  }

  return { raffle, tickets: tickets ?? [], pastRaffles: pastRaffles ?? [], isDemo: false };
}
