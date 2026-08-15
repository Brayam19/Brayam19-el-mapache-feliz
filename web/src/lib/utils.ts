import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function shortenAddress(address?: string | null, chars = 4) {
  if (!address) return "—";
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export function formatTicketNumber(ticketNumber: number, totalTickets: number) {
  const width = Math.max(String(totalTickets - 1).length, 3);
  return String(ticketNumber).padStart(width, "0");
}

export function formatUsdt(amount: number) {
  return new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTime(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date);
}
