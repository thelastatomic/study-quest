"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight, CalendarClock, Flame, Gamepad2, Hourglass, Play, Plus, Trophy, Zap } from "lucide-react";
import { getDashboardData, toggleTaskStatus } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { useGame } from "@/components/providers/GameProvider";
import { useTimer } from "@/components/providers/TimerProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { ErrorBox, ProgressBar, Skeleton } from "@/components/ui/misc";
import { EmptyState } from "@/components/ui/EmptyState";
import { Last7DaysChart, ProgressRing, WeeklySubjectChart } from "@/components/study/charts";
import { TaskRow } from "@/components/study/TaskRow";
import { AchievementIcon } from "@/components/study/AchievementIcon";
import { getAchievementDef, levelProgress } from "@/lib/gamification";
import { formatMinutes, startOfWeek, formatDate } from "@/lib/dates";
import { errorMessage } from "@/lib/utils";
import type { Task } from "@/lib/types";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

export default function DashboardPage() {
  const { celebrate, progressVersion } = useGame();
  const { requestStart, running } = useTimer();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(getDashboardData, []);

  // Recarrega quando o progresso muda em outro lugar (ex.: cronômetro salvo)
  useEffect(() => {
    if (progressVersion > 0) reload();
  }, [progressVersion, reload]);

  async function handleToggle(task: Task) {
    try {
      const { task: t, reward } = await toggleTaskStatus(task.id);
      celebrate(reward);
      if (t.status === "concluida") toast.success("Missão cumprida!", `"${t.title}" concluída.`);
      else toast.info("Tarefa reaberta", `${-reward.xpDelta} XP removidos.`);
    } catch (e) {
      toast.error("Não foi possível atualizar", errorMessage(e));
    }
  }

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading || !data) return <DashboardSkeleton />;

  const { profile } = data;
  const lp = levelProgress(profile.xp);
  const subjectById = new Map(data.subjects.map((s) => [s.id, s]));
  const goalHit = data.todayMinutes >= profile.daily_goal_minutes;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="animate-slide-up">
          <p className="text-sm text-muted">{greeting()},</p>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            {profile.name.split(" ")[0]} <span className="inline-block">👾</span>
          </h1>
        </div>
        <Button size="lg" onClick={requestStart} disabled={!!running} className="w-full sm:w-auto">
          <Play className="size-4" fill="currentColor" /> {running ? "Cronômetro rodando" : "Iniciar estudo"}
        </Button>
      </div>

      {/* Nível + XP */}
      <section className="card relative animate-slide-up overflow-hidden p-5 sm:p-6">
        <div className="absolute -top-20 -right-20 size-64 rounded-full bg-neon-violet/15 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="relative flex size-20 shrink-0 items-center justify-center">
              <svg viewBox="0 0 100 100" className="absolute inset-0 size-full animate-glow-pulse rounded-3xl" style={{ "--glow": "#a78bfa66" } as React.CSSProperties}>
                <defs>
                  <linearGradient id="lvl" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#22d3ee" />
                    <stop offset="0.5" stopColor="#a78bfa" />
                    <stop offset="1" stopColor="#f472b6" />
                  </linearGradient>
                </defs>
                <path d="M50 4 92 27v46L50 96 8 73V27Z" fill="#151429" stroke="url(#lvl)" strokeWidth="4" strokeLinejoin="round" />
              </svg>
              <div className="relative text-center">
                <p className="text-[9px] font-bold tracking-widest text-muted uppercase">Nível</p>
                <p className="font-display text-3xl leading-none font-bold">{lp.level}</p>
              </div>
            </div>
            <div className="sm:hidden">
              <p className="font-display text-xl font-bold">{profile.xp} XP</p>
              <p className="text-xs text-muted">total acumulado</p>
            </div>
          </div>
          <div className="flex-1">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <p className="text-sm font-medium">
                <span className="hidden sm:inline">
                  <span className="font-display text-xl font-bold">{profile.xp} XP</span>
                  <span className="text-muted"> · </span>
                </span>
                <span className="text-muted">faltam</span> <span className="font-semibold text-neon-cyan">{lp.needed - lp.current} XP</span>{" "}
                <span className="text-muted">para o nível {lp.level + 1}</span>
              </p>
              <span className="text-xs text-faint tabular-nums">
                {lp.current}/{lp.needed}
              </span>
            </div>
            <ProgressBar value={lp.current} max={lp.needed} className="h-3.5" />
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
              <Zap className="size-3.5 text-neon-lime" /> 10 min de estudo = 10 XP · tarefa 25 XP · trabalho 40 XP · prova 50 XP
            </p>
          </div>
        </div>
      </section>

      {/* Cards de status */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="card animate-slide-up p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted uppercase">
            <Flame className="size-4 text-orange-400" /> Sequência
          </div>
          <p className="mt-2 font-display text-2xl font-bold whitespace-nowrap xl:text-3xl">
            {data.streak}
            <span className="ml-1 text-base font-medium text-muted">{data.streak === 1 ? "dia" : "dias"}</span>
          </p>
          <p className="mt-1 text-xs text-faint">
            {data.streak === 0 ? "Estude hoje para começar!" : data.todayMinutes > 0 ? "Você já estudou hoje 🔥" : "Estude hoje para manter!"}
          </p>
        </div>

        <div className="card flex animate-slide-up flex-col items-start gap-3 p-4 sm:flex-row sm:items-center lg:flex-col lg:items-start xl:flex-row xl:items-center">
          <ProgressRing value={data.todayMinutes} max={profile.daily_goal_minutes} size={64} color={goalHit ? "#a3e635" : "#22d3ee"}>
            <span className="text-[11px] font-bold">{Math.min(100, Math.round((data.todayMinutes / profile.daily_goal_minutes) * 100))}%</span>
          </ProgressRing>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted uppercase">Hoje</p>
            <p className="font-display text-xl font-bold whitespace-nowrap">{formatMinutes(data.todayMinutes)}</p>
            <p className="text-xs text-faint">meta {formatMinutes(profile.daily_goal_minutes)}</p>
          </div>
        </div>

        <div className="card relative col-span-2 animate-slide-up overflow-hidden border-neon-cyan/30 p-4 lg:col-span-1">
          <div className="absolute -right-6 -bottom-6 opacity-10">
            <Gamepad2 className="size-28 text-neon-cyan" />
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-muted uppercase">
            <Gamepad2 className="size-4 text-neon-cyan" /> Game liberado
          </div>
          <p className="mt-2 font-display text-2xl font-bold whitespace-nowrap text-neon-cyan xl:text-3xl drop-shadow-[0_0_10px_#22d3ee80]">
            {formatMinutes(data.gameMinutesToday)}
          </p>
          <p className="mt-1 text-xs text-faint">hoje · {formatMinutes(data.gameMinutesWeek)} na semana</p>
          <p className="mt-1 text-[11px] text-muted">1h de estudo = 30 min de game</p>
        </div>

        <div className="card col-span-2 animate-slide-up p-4 lg:col-span-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted uppercase">
            <Hourglass className="size-4 text-neon-violet" /> Esta semana
          </div>
          <p className="mt-2 font-display text-2xl font-bold whitespace-nowrap xl:text-3xl">{formatMinutes(data.weekMinutes)}</p>
          <p className="mt-1 text-xs text-faint">desde segunda, {formatDate(startOfWeek())}</p>
        </div>
      </section>

      {/* Gráficos */}
      <section className="grid gap-4 lg:grid-cols-5">
        <div className="card p-5 lg:col-span-3">
          <div className="mb-5 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold">Horas da semana por matéria</h2>
              <p className="text-xs text-muted">Barra = estudado · traço = meta semanal</p>
            </div>
            <Link href="/materias" className="text-xs font-semibold text-neon-cyan hover:underline">
              Matérias
            </Link>
          </div>
          {data.weekBySubject.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              Crie matérias para ver o gráfico.{" "}
              <Link href="/materias" className="font-semibold text-neon-cyan hover:underline">
                Criar agora
              </Link>
            </p>
          ) : (
            <WeeklySubjectChart data={data.weekBySubject} />
          )}
        </div>
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">Últimos 7 dias</h2>
          <p className="mb-6 text-xs text-muted">Verde = meta diária batida</p>
          <Last7DaysChart data={data.last7Days} dailyGoal={profile.daily_goal_minutes} />
        </div>
      </section>

      {/* Tarefas + conquistas */}
      <section className="grid gap-4 lg:grid-cols-5">
        <div className="card p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold">Próximas tarefas</h2>
              {data.overdueCount > 0 && (
                <p className="text-xs font-semibold text-neon-red">
                  {data.overdueCount} {data.overdueCount === 1 ? "atrasada" : "atrasadas"}
                </p>
              )}
            </div>
            <Link href="/tarefas" className="flex shrink-0 items-center gap-1 text-xs font-semibold whitespace-nowrap text-neon-cyan hover:underline">
              Ver todas <ArrowRight className="size-3" />
            </Link>
          </div>
          {data.upcomingTasks.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="Nada pendente!"
              description="Você está em dia. Cadastre provas e trabalhos para não esquecer prazos."
              color="#a3e635"
              className="border-none bg-transparent py-6"
              action={
                <Link
                  href="/tarefas?nova=1"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-xs font-semibold hover:border-neon-cyan/50"
                >
                  <Plus className="size-3.5" /> Nova tarefa
                </Link>
              }
            />
          ) : (
            <div className="space-y-2">
              {data.upcomingTasks.map((t) => (
                <TaskRow
                  key={t.id}
                  task={t}
                  subject={t.subject_id ? subjectById.get(t.subject_id) : undefined}
                  onToggle={handleToggle}
                  compact
                />
              ))}
            </div>
          )}
        </div>

        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Conquistas recentes</h2>
            <Link href="/conquistas" className="flex shrink-0 items-center gap-1 text-xs font-semibold whitespace-nowrap text-neon-cyan hover:underline">
              Ver todas <ArrowRight className="size-3" />
            </Link>
          </div>
          {data.recentAchievements.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <Trophy className="size-10 text-faint" />
              <p className="mt-2 text-sm text-muted">Registre sua primeira sessão para ganhar a primeira medalha.</p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {data.recentAchievements.map((a) => {
                const def = getAchievementDef(a.code);
                const color = def?.color ?? "#fbbf24";
                return (
                  <li key={a.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/60 p-3">
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl border"
                      style={{ borderColor: `${color}80`, background: `${color}1a`, boxShadow: `0 0 16px -6px ${color}` }}
                    >
                      {def && <AchievementIcon name={def.icon} className="size-5" style={{ color }} />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{a.title}</p>
                      <p className="truncate text-xs text-muted">{a.description}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Carregando dashboard">
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="hidden h-12 w-40 sm:block" />
      </div>
      <Skeleton className="h-36 w-full rounded-2xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <Skeleton className="h-72 rounded-2xl lg:col-span-3" />
        <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
      </div>
    </div>
  );
}
