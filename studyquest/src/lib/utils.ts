export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function errorMessage(err: unknown, fallback = "Algo deu errado. Tente novamente.") {
  return err instanceof Error && err.message ? err.message : fallback;
}

/** Cor hex com transparência (#rrggbb + alpha 0..1). */
export function withAlpha(hex: string, alpha: number) {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${a}`;
}

export const SUBJECT_COLORS = [
  "#22d3ee",
  "#a78bfa",
  "#f472b6",
  "#4ade80",
  "#fb923c",
  "#facc15",
  "#60a5fa",
  "#f87171",
  "#2dd4bf",
  "#e879f9",
];
