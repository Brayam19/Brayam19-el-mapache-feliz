"use client";

import { useCallback, useMemo, useState } from "react";
import { CircleDollarSign, Dices, Loader2, Radio, Ticket, Trash2 } from "lucide-react";

import { CountdownTimer } from "@/components/countdown-timer";
import { LotteryInfoCard } from "@/components/lottery-info-card";
import { RaffleHistory } from "@/components/raffle-history";
import { TicketGrid } from "@/components/ticket-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useBuyTickets } from "@/hooks/useBuyTickets";
import { useRealtimeTickets } from "@/hooks/useRealtimeTickets";
import type { RaffleBoardData } from "@/lib/supabase/queries";
import { formatTicketNumber, formatUsdt } from "@/lib/utils";
import { explorerTxUrl } from "@/lib/web3/config";

const RANDOM_PICK_SIZES = [1, 5, 10];

export function RaffleBoard({ raffle, tickets, pastRaffles, isDemo }: RaffleBoardData) {
  const [selected, setSelected] = useState<number[]>([]);
  const { ticketsByNumber, isLive } = useRealtimeTickets(raffle?.id ?? null, tickets);
  const { buy, step, error, txHash, isContractConfigured } = useBuyTickets(raffle);

  const totalTickets = raffle?.total_tickets ?? 0;

  const stats = useMemo(() => {
    let sold = 0;
    let reserved = 0;
    ticketsByNumber.forEach((ticket) => {
      if (ticket.status === "sold") sold += 1;
      if (ticket.status === "reserved") reserved += 1;
    });
    return { sold, reserved, available: totalTickets - sold - reserved };
  }, [ticketsByNumber, totalTickets]);

  const toggle = useCallback((ticketNumber: number) => {
    setSelected((current) =>
      current.includes(ticketNumber)
        ? current.filter((value) => value !== ticketNumber)
        : [...current, ticketNumber].sort((a, b) => a - b),
    );
  }, []);

  const pickRandom = useCallback(
    (count: number) => {
      setSelected((current) => {
        const taken = new Set([...current, ...Array.from(ticketsByNumber.keys())]);
        const picks: number[] = [];
        let guard = 0;
        while (picks.length < count && guard < totalTickets * 5 && taken.size < totalTickets) {
          const candidate = Math.floor(Math.random() * totalTickets);
          guard += 1;
          if (taken.has(candidate)) continue;
          taken.add(candidate);
          picks.push(candidate);
        }
        return [...current, ...picks].sort((a, b) => a - b);
      });
    },
    [ticketsByNumber, totalTickets],
  );

  if (!raffle) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <CardHeader>
          <CardTitle>No hay sorteos activos</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Vuelve pronto: el próximo Gran Pozo USDT se anunciará aquí.
        </CardContent>
      </Card>
    );
  }

  const total = selected.length * raffle.ticket_price;
  const isBusy = step === "approving" || step === "buying" || step === "recording";
  const busyLabel =
    step === "approving" ? "Aprobando USDT..." : step === "buying" ? "Comprando..." : "Registrando compra...";

  return (
    <div className="space-y-6">
      <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader className="gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Sorteo activo</Badge>
              {isDemo ? <Badge variant="warning">Modo demo (sin Supabase)</Badge> : null}
              {isLive ? (
                <Badge variant="muted" className="gap-1">
                  <Radio className="h-3 w-3 text-tether-soft" /> En vivo
                </Badge>
              ) : null}
            </div>
            <h1 className="text-3xl font-black tracking-tight text-balance sm:text-4xl">{raffle.title}</h1>
            <p className="text-sm text-muted-foreground">
              Boleto a{" "}
              <span className="font-semibold text-tether-soft">{formatUsdt(raffle.ticket_price)} USDT</span> · Pozo
              potencial{" "}
              <span className="font-semibold text-foreground">
                {formatUsdt(raffle.ticket_price * raffle.total_tickets * 0.9)} USDT
              </span>{" "}
              (90% para el ganador)
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <CountdownTimer drawDate={raffle.draw_date} />

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg border border-border/60 bg-secondary/30 py-2">
                <p className="font-mono text-lg font-bold text-foreground">{stats.available}</p>
                <p className="uppercase tracking-[0.14em] text-muted-foreground">Disponibles</p>
              </div>
              <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 py-2">
                <p className="font-mono text-lg font-bold text-amber-300">{stats.reserved}</p>
                <p className="uppercase tracking-[0.14em] text-muted-foreground">Reservados</p>
              </div>
              <div className="rounded-lg border border-rose-500/25 bg-rose-500/5 py-2">
                <p className="font-mono text-lg font-bold text-rose-300">{stats.sold}</p>
                <p className="uppercase tracking-[0.14em] text-muted-foreground">Vendidos</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                <Dices className="h-4 w-4" /> Selección aleatoria
              </span>
              {RANDOM_PICK_SIZES.map((size) => (
                <Button key={size} variant="outline" size="sm" onClick={() => pickRandom(size)} disabled={isBusy}>
                  +{size}
                </Button>
              ))}
              {selected.length > 0 ? (
                <Button variant="ghost" size="sm" onClick={() => setSelected([])} disabled={isBusy}>
                  <Trash2 className="h-4 w-4" /> Limpiar
                </Button>
              ) : null}
            </div>

            <TicketGrid
              totalTickets={raffle.total_tickets}
              ticketsByNumber={ticketsByNumber}
              selected={selected}
              onToggle={toggle}
              disabled={isBusy}
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <Ticket className="h-5 w-5 text-tether-soft" />
              <CardTitle>Tu selección</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {selected.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Toca los números de la cuadrícula o usa la selección aleatoria.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5" data-testid="selected-tickets">
                  {selected.map((ticketNumber) => (
                    <button
                      key={ticketNumber}
                      type="button"
                      onClick={() => toggle(ticketNumber)}
                      className="rounded-md border border-tether/50 bg-tether/10 px-2 py-1 font-mono text-xs text-tether-soft"
                    >
                      {formatTicketNumber(ticketNumber, raffle.total_tickets)}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-secondary/30 px-3 py-2 text-sm">
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <CircleDollarSign className="h-4 w-4" /> Total
                </span>
                <span className="font-mono font-bold text-tether-soft" data-testid="cart-total">
                  {formatUsdt(total)} USDT
                </span>
              </div>

              <Button
                className="w-full"
                size="lg"
                disabled={selected.length === 0 || isBusy}
                onClick={() => void buy(selected)}
                data-testid="buy-button"
              >
                {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {isBusy ? busyLabel : `Comprar ${selected.length || ""} boleto${selected.length === 1 ? "" : "s"}`}
              </Button>

              {!isContractConfigured ? (
                <p className="text-xs text-amber-300/90">
                  Contrato no configurado: define <code>NEXT_PUBLIC_RAFFLE_CONTRACT_ADDRESS</code> y{" "}
                  <code>NEXT_PUBLIC_USDT_ADDRESS</code> para habilitar las compras on-chain.
                </p>
              ) : null}
              {error ? <p className="text-xs text-rose-300">{error}</p> : null}
              {step === "success" && txHash ? (
                <a
                  href={explorerTxUrl(raffle.chain_id, txHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-tether-soft hover:underline"
                >
                  ¡Compra confirmada! Ver transacción
                </a>
              ) : null}
            </CardContent>
          </Card>

          <LotteryInfoCard raffle={raffle} />
        </div>
      </section>

      <RaffleHistory raffles={pastRaffles} />
    </div>
  );
}
