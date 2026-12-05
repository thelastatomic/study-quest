"use client";

import { Lock, Trophy } from "lucide-react";
import { getAchievementsOverview } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { ErrorBox, PageHeader, ProgressBar, Skeleton } from "@/components/ui/misc";
import { AchievementIcon } from "@/components/study/AchievementIcon";
import { cn } from "@/lib/utils";

export default function AchievementsPage() {
  const { data, loading, error, reload } = useAsync(getAchievementsOverview, []);

  const unlockedCount = data?.filter((a) => a.unlocked).length ?? 0;
  const total = data?.length ?? 0;

  return (
    <div>
      <PageHeader title="Conquistas" subtitle="Medalhas que você desbloqueia estudando. Quais faltam para a sua coleção?" />

      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading || !data ? (
        <>
          <Skeleton className="mb-6 h-24 rounded-2xl" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-2xl" />
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="card mb-6 flex items-center gap-4 p-5">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-neon-amber/15 ring-1 ring-neon-amber/40">
              <Trophy className="size-7 text-neon-amber drop-shadow-[0_0_8px_#fbbf24]" />
            </div>
            <div className="flex-1">
              <p className="font-display text-xl font-bold">
                {unlockedCount} de {total} medalhas
              </p>
              <ProgressBar value={unlockedCount} max={total} color="#fbbf24" className="mt-2" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {data.map(({ def, unlocked, progress }, i) => (
              <article
                key={def.code}
                className={cn(
                  "card relative flex animate-slide-up flex-col items-center overflow-hidden p-4 text-center sm:p-5",
                  unlocked ? "border-transparent" : "opacity-80",
                )}
                style={{
                  animationDelay: `${i * 40}ms`,
                  ...(unlocked ? { boxShadow: `0 0 0 1px ${def.color}66, 0 0 30px -12px ${def.color}` } : {}),
                }}
              >
                {unlocked && (
                  <div className="absolute -top-12 size-32 rounded-full blur-3xl" style={{ background: `${def.color}33` }} />
                )}
                <div className="relative mb-3">
                  <svg viewBox="0 0 100 100" className="size-20 sm:size-24" aria-hidden>
                    <path
                      d="M50 4 90 27v46L50 96 10 73V27Z"
                      fill={unlocked ? `${def.color}1f` : "#151429"}
                      stroke={unlocked ? def.color : "#27254a"}
                      strokeWidth="3"
                      strokeLinejoin="round"
                      style={unlocked ? { filter: `drop-shadow(0 0 8px ${def.color})` } : undefined}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    {unlocked ? (
                      <AchievementIcon name={def.icon} className="size-9" style={{ color: def.color }} />
                    ) : (
                      <Lock className="size-7 text-faint" />
                    )}
                  </div>
                </div>
                <h3 className={cn("relative font-display text-sm font-semibold sm:text-base", !unlocked && "text-muted")}>
                  {def.title}
                </h3>
                <p className="relative mt-1 text-xs text-muted">{def.description}</p>
                <div className="relative mt-auto w-full pt-4">
                  {unlocked ? (
                    <p className="text-[11px] font-semibold" style={{ color: def.color }}>
                      Desbloqueada em{" "}
                      {new Date(unlocked.unlocked_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}
                    </p>
                  ) : (
                    <>
                      <ProgressBar value={progress.value} max={progress.target} color={def.color} glow={false} className="h-1.5" />
                      <p className="mt-1.5 text-[11px] text-faint">{progress.label}</p>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
