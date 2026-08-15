"use client";

import { useEffect, useMemo, useState } from "react";

import { getSupabaseClient } from "@/lib/supabase/client";
import type { TicketRow } from "@/lib/supabase/types";

/**
 * Keeps the ticket grid in sync with Supabase Realtime: any insert/update on
 * `tickets` for this raffle is applied instantly for every visitor.
 */
export function useRealtimeTickets(raffleId: string | null, initialTickets: TicketRow[]) {
  const [tickets, setTickets] = useState<TicketRow[]>(initialTickets);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    setTickets(initialTickets);
  }, [initialTickets]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !raffleId) return;

    const channel = supabase
      .channel(`tickets:${raffleId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tickets", filter: `raffle_id=eq.${raffleId}` },
        (payload) => {
          setTickets((current) => {
            if (payload.eventType === "DELETE") {
              const removed = payload.old as TicketRow;
              return current.filter((ticket) => ticket.id !== removed.id);
            }

            const row = payload.new as TicketRow;
            const index = current.findIndex((ticket) => ticket.ticket_number === row.ticket_number);
            if (index === -1) return [...current, row];

            const next = [...current];
            next[index] = row;
            return next;
          });
        },
      )
      .subscribe((status) => setIsLive(status === "SUBSCRIBED"));

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [raffleId]);

  const ticketsByNumber = useMemo(() => {
    const map = new Map<number, TicketRow>();
    for (const ticket of tickets) {
      if (ticket.status !== "available") map.set(ticket.ticket_number, ticket);
    }
    return map;
  }, [tickets]);

  return { tickets, ticketsByNumber, isLive, setTickets };
}
