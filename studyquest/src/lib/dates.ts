import type { ISODate } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

/** Converte Date para YYYY-MM-DD no fuso local. */
export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today(): ISODate {
  return toISODate(new Date());
}

/** Interpreta YYYY-MM-DD como data local (meio-dia, evitando problemas de fuso). */
export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(s: ISODate, days: number): ISODate {
  const d = parseISODate(s);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Diferença em dias (b - a). */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((parseISODate(b).getTime() - parseISODate(a).getTime()) / 86_400_000);
}

/** Segunda-feira da semana da data informada. */
export function startOfWeek(s: ISODate = today()): ISODate {
  const d = parseISODate(s);
  const day = (d.getDay() + 6) % 7; // 0 = segunda
  return addDays(s, -day);
}

export function formatDate(s: ISODate) {
  return parseISODate(s)
    .toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
    .replace(".", "")
    .replace(" de ", " ");
}

export function formatLongDate(s: ISODate) {
  return parseISODate(s).toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });
}

/** "2h 30min", "45min" */
export function formatMinutes(min: number): string {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r}min`;
  if (r === 0) return `${h}h`;
  return `${h}h ${r}min`;
}

/** Texto relativo ao prazo: "Hoje", "Amanhã", "em 3 dias", "há 2 dias". */
export function relativeDue(s: ISODate): string {
  const d = diffDays(today(), s);
  if (d === 0) return "Hoje";
  if (d === 1) return "Amanhã";
  if (d === -1) return "Ontem";
  if (d > 1) return `em ${d} dias`;
  return `há ${-d} dias`;
}
