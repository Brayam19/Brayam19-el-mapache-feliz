import { ExternalLink, History } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { RaffleRow } from "@/lib/supabase/types";
import { explorerTxUrl } from "@/lib/web3/config";
import { formatDateTime, formatTicketNumber, shortenAddress } from "@/lib/utils";

export function RaffleHistory({ raffles }: { raffles: RaffleRow[] }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <History className="h-5 w-5 text-tether-soft" />
        <CardTitle>Historial de sorteos</CardTitle>
      </CardHeader>
      <CardContent>
        {raffles.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay sorteos liquidados.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                <tr className="border-b border-border/60">
                  <th className="py-2 pr-3 font-medium">Sorteo</th>
                  <th className="py-2 pr-3 font-medium">Fecha</th>
                  <th className="py-2 pr-3 font-medium">Número</th>
                  <th className="py-2 pr-3 font-medium">Ganador</th>
                  <th className="py-2 font-medium">Tx</th>
                </tr>
              </thead>
              <tbody>
                {raffles.map((raffle) => (
                  <tr key={raffle.id} className="border-b border-border/40 last:border-none">
                    <td className="py-3 pr-3 font-medium text-foreground">{raffle.title}</td>
                    <td className="py-3 pr-3 text-muted-foreground">{formatDateTime(raffle.draw_date)}</td>
                    <td className="py-3 pr-3">
                      <Badge>
                        {raffle.winning_number === null
                          ? "—"
                          : formatTicketNumber(raffle.winning_number, raffle.total_tickets)}
                      </Badge>
                    </td>
                    <td className="py-3 pr-3 font-mono text-xs text-muted-foreground">
                      {shortenAddress(raffle.winner_address)}
                    </td>
                    <td className="py-3">
                      {raffle.settle_transaction_hash ? (
                        <a
                          href={explorerTxUrl(raffle.chain_id, raffle.settle_transaction_hash)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-tether-soft hover:underline"
                        >
                          Ver <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
