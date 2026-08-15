import type { Metadata } from "next";

import { Navbar } from "@/components/navbar";
import { Providers } from "@/components/providers";

import "./globals.css";

export const metadata: Metadata = {
  title: "El Mapache Feliz | Gran Pozo USDT",
  description:
    "Rifas on-chain en USDT con pagos automáticos: 90% para el ganador, resultados verificables en la lotería oficial.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="dark">
      <body className="min-h-screen">
        <Providers>
          <Navbar />
          <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-10">{children}</main>
          <footer className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
            El Mapache Feliz · Contratos inmutables · Juega con responsabilidad
          </footer>
        </Providers>
      </body>
    </html>
  );
}
