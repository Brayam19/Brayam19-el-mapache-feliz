import { ExternalLink, ShieldCheck } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { RaffleRow } from "@/lib/supabase/types";
import { formatDateTime } from "@/lib/utils";

export function LotteryInfoCard({ raffle }: { raffle: RaffleRow }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <ShieldCheck className="h-5 w-5 text-tether-soft" />
        <CardTitle>Transparencia del sorteo</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-muted-foreground">
        <p className="text-balance">
          El ganador se determina según los <span className="font-semibold text-foreground">últimos 3 dígitos</span> del
          Primer Premio de <span className="font-semibold text-tether-soft">{raffle.external_lottery_name}</span> el día{" "}
          <span className="font-semibold text-foreground">{formatDateTime(raffle.draw_date)} (UTC)</span>.
        </p>
        <p>
          El pago se ejecuta on-chain: 90% del pozo para el boleto ganador y 10% para la billetera administradora, sin
          intervención manual.
        </p>
        {raffle.external_lottery_url ? (
          <a
            href={raffle.external_lottery_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-md border border-tether/40 px-3 py-2 text-sm font-semibold text-tether-soft transition-colors hover:bg-tether/10"
          >
            Ver resultados oficiales
            <ExternalLink className="h-4 w-4" />
          </a>
        ) : null}
      </CardContent>
    </Card>
  );
}
