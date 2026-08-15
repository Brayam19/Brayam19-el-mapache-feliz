"use client";

import { useEffect, useState } from "react";

function diffParts(target: number) {
  const total = Math.max(0, target - Date.now());
  return {
    total,
    days: Math.floor(total / 86_400_000),
    hours: Math.floor((total / 3_600_000) % 24),
    minutes: Math.floor((total / 60_000) % 60),
    seconds: Math.floor((total / 1000) % 60),
  };
}

export function CountdownTimer({ drawDate }: { drawDate: string }) {
  const target = new Date(drawDate).getTime();
  const [parts, setParts] = useState(() => diffParts(target));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setParts(diffParts(target));
    const interval = setInterval(() => setParts(diffParts(target)), 1000);
    return () => clearInterval(interval);
  }, [target]);

  const cells = [
    { label: "Días", value: parts.days },
    { label: "Horas", value: parts.hours },
    { label: "Min", value: parts.minutes },
    { label: "Seg", value: parts.seconds },
  ];

  return (
    <div className="grid grid-cols-4 gap-2" aria-label="Cuenta regresiva del sorteo" suppressHydrationWarning>
      {cells.map((cell) => (
        <div
          key={cell.label}
          className="rounded-lg border border-tether/25 bg-tether/5 px-2 py-3 text-center animate-pulse-glow"
        >
          <p className="font-mono text-2xl font-bold text-tether-soft sm:text-3xl" suppressHydrationWarning>
            {mounted ? String(cell.value).padStart(2, "0") : "--"}
          </p>
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{cell.label}</p>
        </div>
      ))}
    </div>
  );
}
