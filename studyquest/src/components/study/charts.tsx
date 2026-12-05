"use client";

import type { Subject } from "@/lib/types";
import { formatMinutes, parseISODate, today } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** Barras horizontais: horas da semana por matéria vs. meta semanal. */
export function WeeklySubjectChart({
  data,
}: {
  data: Array<{ subject: Subject; minutes: number; goalMinutes: number }>;
}) {
  const max = Math.max(60, ...data.map((d) => Math.max(d.minutes, d.goalMinutes)));
  return (
    <ul className="space-y-4">
      {data.map(({ subject, minutes, goalMinutes }) => {
        const pct = (minutes / max) * 100;
        const goalPct = (goalMinutes / max) * 100;
        const reached = goalMinutes > 0 && minutes >= goalMinutes;
        return (
          <li key={subject.id}>
            <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: subject.color, boxShadow: `0 0 8px ${subject.color}` }} />
                <span className="truncate font-medium">{subject.name}</span>
              </span>
              <span className="shrink-0 text-xs text-muted tabular-nums">
                <span className={cn("font-semibold", reached ? "text-neon-lime" : "text-ink")}>{formatMinutes(minutes)}</span>
                {goalMinutes > 0 && <> / {formatMinutes(goalMinutes)}</>}
                {reached && " ✓"}
              </span>
            </div>
            <div className="relative h-3 rounded-full bg-surface-3">
              <div
                className="h-full rounded-full transition-[width] duration-700 ease-out"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, ${subject.color}99, ${subject.color})`,
                  boxShadow: minutes > 0 ? `0 0 14px -2px ${subject.color}` : undefined,
                }}
              />
              {goalMinutes > 0 && (
                <span
                  className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-ink/60"
                  style={{ left: `calc(${goalPct}% - 1px)` }}
                  title={`Meta: ${formatMinutes(goalMinutes)}`}
                />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Colunas: minutos estudados nos últimos 7 dias. */
export function Last7DaysChart({ data, dailyGoal }: { data: Array<{ date: string; minutes: number }>; dailyGoal: number }) {
  const max = Math.max(dailyGoal, 30, ...data.map((d) => d.minutes));
  const t = today();
  const goalPct = (dailyGoal / max) * 100;
  return (
    <div className="relative">
      <div className="relative mt-5 flex h-40 items-end gap-2 sm:gap-3">
        <div
          className="pointer-events-none absolute inset-x-0 border-t border-dashed border-neon-amber/40"
          style={{ bottom: `${goalPct}%` }}
        >
          <span className="absolute -top-4 left-0 rounded bg-surface px-1 text-[10px] text-neon-amber/80">meta {formatMinutes(dailyGoal)}</span>
        </div>
        {data.map((d) => {
          const h = (d.minutes / max) * 100;
          const isToday = d.date === t;
          const hit = d.minutes >= dailyGoal;
          return (
            <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end">
              <span className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full rounded-md bg-surface-3 px-1.5 py-0.5 text-[10px] whitespace-nowrap opacity-0 transition group-hover:opacity-100">
                {formatMinutes(d.minutes)}
              </span>
              <div
                className={cn(
                  "w-full rounded-t-lg transition-[height] duration-700 ease-out",
                  d.minutes === 0 && "bg-surface-3",
                )}
                style={{
                  height: d.minutes === 0 ? "4px" : `${Math.max(4, h)}%`,
                  background:
                    d.minutes === 0
                      ? undefined
                      : hit
                        ? "linear-gradient(180deg, #a3e635, #a3e63566)"
                        : "linear-gradient(180deg, #22d3ee, #a78bfa66)",
                  boxShadow: isToday && d.minutes > 0 ? "0 0 18px -4px #22d3ee" : undefined,
                }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">
        {data.map((d) => (
          <span
            key={d.date}
            className={cn("flex-1 text-center text-[11px] capitalize", d.date === t ? "font-bold text-neon-cyan" : "text-faint")}
          >
            {d.date === t ? "hoje" : parseISODate(d.date).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Anel de progresso (meta diária). */
export function ProgressRing({ value, max, size = 88, color = "#22d3ee", children }: {
  value: number;
  max: number;
  size?: number;
  color?: string;
  children?: React.ReactNode;
}) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#1d1b38" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 0.8s ease-out", filter: `drop-shadow(0 0 6px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
