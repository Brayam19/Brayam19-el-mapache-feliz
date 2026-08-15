"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { TicketRow } from "@/lib/supabase/types";
import { cn, formatTicketNumber } from "@/lib/utils";

const PAGE_SIZE = 100;

interface TicketGridProps {
  totalTickets: number;
  ticketsByNumber: Map<number, TicketRow>;
  selected: number[];
  onToggle: (ticketNumber: number) => void;
  disabled?: boolean;
}

export function TicketGrid({ totalTickets, ticketsByNumber, selected, onToggle, disabled }: TicketGridProps) {
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(totalTickets / PAGE_SIZE));
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const start = page * PAGE_SIZE;
  const numbers = Array.from({ length: Math.min(PAGE_SIZE, totalTickets - start) }, (_, index) => start + index);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {formatTicketNumber(start, totalTickets)} – {formatTicketNumber(start + numbers.length - 1, totalTickets)}
        </p>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Página anterior"
            disabled={page === 0}
            onClick={() => setPage((current) => Math.max(0, current - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-[4.5rem] text-center text-xs text-muted-foreground">
            {page + 1} / {pageCount}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Página siguiente"
            disabled={page >= pageCount - 1}
            onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid-scroll grid max-h-[26rem] grid-cols-5 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-8 lg:grid-cols-10">
        {numbers.map((ticketNumber) => {
          const ticket = ticketsByNumber.get(ticketNumber);
          const status = ticket?.status ?? "available";
          const isSelected = selectedSet.has(ticketNumber);
          const isTaken = status !== "available";

          return (
            <button
              key={ticketNumber}
              type="button"
              data-testid={`ticket-${ticketNumber}`}
              data-status={isSelected ? "selected" : status}
              aria-pressed={isSelected}
              disabled={isTaken || disabled}
              onClick={() => onToggle(ticketNumber)}
              className={cn(
                "rounded-md border py-2 font-mono text-xs font-semibold transition-all",
                status === "available" && "border-border/70 bg-secondary/40 text-foreground hover:border-tether hover:text-tether-soft",
                status === "reserved" && "cursor-not-allowed border-amber-500/30 bg-amber-500/10 text-amber-300/80",
                status === "sold" && "cursor-not-allowed border-rose-500/25 bg-rose-500/10 text-rose-300/70 line-through",
                isSelected && "border-tether bg-tether text-primary-foreground shadow-glow",
                disabled && status === "available" && "opacity-60",
              )}
            >
              {formatTicketNumber(ticketNumber, totalTickets)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
