"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { PawPrint } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-tether/15 text-tether-soft">
            <PawPrint className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-black uppercase tracking-[0.18em] text-tether-soft">El Mapache</p>
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-muted-foreground">Feliz</p>
          </div>
        </div>

        <ConnectButton
          showBalance={{ smallScreen: false, largeScreen: true }}
          chainStatus={{ smallScreen: "icon", largeScreen: "full" }}
          accountStatus={{ smallScreen: "avatar", largeScreen: "full" }}
        />
      </div>
    </header>
  );
}
