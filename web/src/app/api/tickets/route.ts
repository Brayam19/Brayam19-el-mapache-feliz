import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

import type { Database } from "@/lib/supabase/types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

interface RecordTicketsBody {
  raffleId?: string;
  ticketNumbers?: number[];
  ownerAddress?: string;
  transactionHash?: string;
}

/**
 * Records a confirmed on-chain purchase so every connected client sees the
 * tickets flip to `sold` through Supabase Realtime.
 */
export async function POST(request: Request) {
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: "Supabase no está configurado en el servidor." }, { status: 503 });
  }

  const body = (await request.json().catch(() => ({}))) as RecordTicketsBody;
  const { raffleId, ticketNumbers, ownerAddress, transactionHash } = body;

  if (!raffleId || !Array.isArray(ticketNumbers) || ticketNumbers.length === 0 || !ownerAddress || !transactionHash) {
    return NextResponse.json({ error: "Payload inválido." }, { status: 400 });
  }

  const supabase = createClient<Database>(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });

  const { error } = await supabase.from("tickets").upsert(
    ticketNumbers.map((ticketNumber) => ({
      raffle_id: raffleId,
      ticket_number: ticketNumber,
      owner_address: ownerAddress.toLowerCase(),
      transaction_hash: transactionHash,
      status: "sold" as const,
    })),
    { onConflict: "raffle_id,ticket_number" },
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, recorded: ticketNumbers.length });
}
