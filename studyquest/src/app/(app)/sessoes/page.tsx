"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BookOpen, CalendarSearch, Clock, Pencil, Play, Plus, Timer, Trash2, Zap } from "lucide-react";
import type { SessionInput, StudySession } from "@/lib/types";
import { createSession, deleteSession, getSessions, getSubjects, updateSession } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { useToast } from "@/components/providers/ToastProvider";
import { useGame } from "@/components/providers/GameProvider";
import { useTimer } from "@/components/providers/TimerProvider";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { ErrorBox, ListSkeleton, PageHeader } from "@/components/ui/misc";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SessionFormModal } from "@/components/study/forms";
import { addDays, formatLongDate, formatMinutes, today } from "@/lib/dates";
import { gameMinutesFor } from "@/lib/gamification";
import { errorMessage } from "@/lib/utils";

type Period = "7" | "14" | "30" | "mes" | "tudo" | "custom";

const PERIODS: Array<{ value: Period; label: string }> = [
  { value: "7", label: "Últimos 7 dias" },
  { value: "14", label: "Últimas 2 semanas" },
  { value: "30", label: "Últimos 30 dias" },
  { value: "mes", label: "Este mês" },
  { value: "tudo", label: "Todo o período" },
  { value: "custom", label: "Personalizado" },
];

function rangeFor(period: Period, from: string, to: string): { from?: string; to?: string } {
  const t = today();
  switch (period) {
    case "7":
      return { from: addDays(t, -6), to: t };
    case "14":
      return { from: addDays(t, -13), to: t };
    case "30":
      return { from: addDays(t, -29), to: t };
    case "mes":
      return { from: t.slice(0, 8) + "01", to: t };
    case "custom":
      return { from: from || undefined, to: to || undefined };
    default:
      return {};
  }
}

export default function SessionsPage() {
  const toast = useToast();
  const { celebrate, progressVersion } = useGame();
  const { requestStart, running } = useTimer();

  const [subjectId, setSubjectId] = useState("");
  const [period, setPeriod] = useState<Period>("14");
  const [from, setFrom] = useState(addDays(today(), -13));
  const [to, setTo] = useState(today());

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StudySession | null>(null);
  const [deleting, setDeleting] = useState<StudySession | null>(null);

  const subjectsQ = useAsync(() => getSubjects(), []);
  const range = rangeFor(period, from, to);
  const sessionsQ = useAsync(
    () => getSessions({ subjectId: subjectId || undefined, ...range }),
    [subjectId, range.from, range.to],
  );

  // sessão salva pelo cronômetro → recarrega a lista
  useEffect(() => {
    if (progressVersion > 0) sessionsQ.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressVersion]);

  const subjects = subjectsQ.data ?? [];
  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const sessions = sessionsQ.data ?? [];

  const grouped = useMemo(() => {
    const map = new Map<string, StudySession[]>();
    for (const s of sessions) {
      const list = map.get(s.date) ?? [];
      list.push(s);
      map.set(s.date, list);
    }
    return [...map.entries()];
  }, [sessions]);

  const totalMin = sessions.reduce((a, s) => a + s.duration_minutes, 0);
  const totalXp = sessions.reduce((a, s) => a + s.xp_earned, 0);

  function openNew() {
    setEditing(null);
    setFormOpen(true);
  }

  async function handleSubmit(input: SessionInput) {
    if (editing) {
      const { reward } = await updateSession(editing.id, input);
      toast.success("Sessão atualizada!", reward.xpDelta !== 0 ? `${reward.xpDelta > 0 ? "+" : ""}${reward.xpDelta} XP` : undefined);
      celebrate(reward);
    } else {
      const { reward } = await createSession(input);
      toast.success("Sessão registrada!", `+${reward.xpDelta} XP e ${formatMinutes(gameMinutesFor(input.duration_minutes))} de game liberados.`);
      celebrate(reward);
    }
    setFormOpen(false);
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      const reward = await deleteSession(deleting.id);
      celebrate(reward);
      toast.success("Sessão excluída", `${-reward.xpDelta} XP removidos.`);
      setDeleting(null);
    } catch (e) {
      toast.error("Não foi possível excluir", errorMessage(e));
    }
  }

  const noSubjects = !subjectsQ.loading && subjects.length === 0;
  const filtersActive = subjectId !== "" || period !== "tudo";

  return (
    <div>
      <PageHeader
        title="Sessões de estudo"
        subtitle="Cada 10 minutos estudados = 10 XP. Registre manualmente ou use o cronômetro."
        actions={
          <>
            <Button variant="secondary" onClick={requestStart} disabled={!!running || noSubjects}>
              <Play className="size-4 text-neon-lime" fill="currentColor" /> {running ? "Cronômetro rodando" : "Iniciar estudo"}
            </Button>
            <Button onClick={openNew} disabled={noSubjects}>
              <Plus className="size-4" /> Registrar sessão
            </Button>
          </>
        }
      />

      {noSubjects ? (
        <EmptyState
          icon={BookOpen}
          title="Crie uma matéria primeiro"
          description="As sessões de estudo ficam ligadas a uma matéria. Cadastre pelo menos uma para começar."
          action={
            <Link
              href="/materias"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-cyan via-neon-violet to-neon-pink px-4 py-2 text-sm font-semibold text-bg"
            >
              <Plus className="size-4" /> Ir para Matérias
            </Link>
          }
        />
      ) : (
        <>
          {/* Filtros */}
          <div className="card mb-5 grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
            <Field label="Matéria">
              {(id) => (
                <Select id={id} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                  <option value="">Todas as matérias</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Período">
              {(id) => (
                <Select id={id} value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
                  {PERIODS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            {period === "custom" && (
              <>
                <Field label="De">
                  {(id) => <Input id={id} type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />}
                </Field>
                <Field label="Até">
                  {(id) => <Input id={id} type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />}
                </Field>
              </>
            )}
          </div>

          {/* Resumo */}
          <div className="mb-5 grid grid-cols-3 gap-3">
            {[
              { icon: Timer, label: "Sessões", value: String(sessions.length), color: "#22d3ee" },
              { icon: Clock, label: "Tempo total", value: formatMinutes(totalMin), color: "#a78bfa" },
              { icon: Zap, label: "XP ganho", value: `${totalXp}`, color: "#a3e635" },
            ].map(({ icon: Icon, label, value, color }) => (
              <div key={label} className="card p-3 sm:p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-muted uppercase sm:text-xs">
                  <Icon className="size-3.5" style={{ color }} /> {label}
                </p>
                <p className="mt-1 font-display text-lg font-bold sm:text-2xl">{sessionsQ.loading ? "…" : value}</p>
              </div>
            ))}
          </div>

          {sessionsQ.error ? (
            <ErrorBox message={sessionsQ.error} onRetry={sessionsQ.reload} />
          ) : sessionsQ.loading || subjectsQ.loading ? (
            <ListSkeleton rows={5} />
          ) : sessions.length === 0 ? (
            <EmptyState
              icon={CalendarSearch}
              title={filtersActive ? "Nenhuma sessão nesse filtro" : "Nenhuma sessão ainda"}
              description={
                filtersActive
                  ? "Tente outro período ou matéria — ou registre uma sessão agora."
                  : "Registre sua primeira sessão e ganhe a conquista “Primeira sessão”!"
              }
              color="#a78bfa"
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {filtersActive && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSubjectId("");
                        setPeriod("tudo");
                      }}
                    >
                      Limpar filtros
                    </Button>
                  )}
                  <Button onClick={openNew}>
                    <Plus className="size-4" /> Registrar sessão
                  </Button>
                </div>
              }
            />
          ) : (
            <div className="space-y-6">
              {grouped.map(([date, list]) => (
                <section key={date} className="animate-fade-in">
                  <h2 className="mb-2 flex items-center justify-between text-xs font-semibold tracking-wide text-muted uppercase">
                    <span>{date === today() ? "Hoje" : formatLongDate(date)}</span>
                    <span className="text-faint normal-case">{formatMinutes(list.reduce((a, s) => a + s.duration_minutes, 0))}</span>
                  </h2>
                  <div className="space-y-2">
                    {list.map((s) => {
                      const subj = subjectById.get(s.subject_id);
                      const color = subj?.color ?? "#9a97c4";
                      return (
                        <div
                          key={s.id}
                          className="flex items-center gap-3 rounded-xl border border-line bg-surface/80 p-3 transition hover:border-neon-violet/30 sm:p-4"
                        >
                          <span
                            className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl text-[11px] leading-tight font-bold"
                            style={{ background: `${color}1a`, color, boxShadow: `inset 0 0 0 1px ${color}55` }}
                          >
                            <span className="text-sm">{s.duration_minutes}</span>min
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{subj?.name ?? "Matéria removida"}</p>
                            <p className="truncate text-xs text-muted">{s.notes || "Sem anotação"}</p>
                          </div>
                          <span className="hidden shrink-0 text-xs font-bold text-neon-lime sm:inline">+{s.xp_earned} XP</span>
                          <div className="flex shrink-0 gap-0.5">
                            <button
                              onClick={() => {
                                setEditing(s);
                                setFormOpen(true);
                              }}
                              className="rounded-lg p-2 text-faint transition hover:bg-surface-3 hover:text-neon-cyan"
                              aria-label="Editar sessão"
                            >
                              <Pencil className="size-4" />
                            </button>
                            <button
                              onClick={() => setDeleting(s)}
                              className="rounded-lg p-2 text-faint transition hover:bg-surface-3 hover:text-neon-red"
                              aria-label="Excluir sessão"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <SessionFormModal
        open={formOpen}
        session={editing}
        subjects={subjects}
        initial={subjectId ? { subject_id: subjectId } : undefined}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Excluir sessão?"
        message={
          deleting && (
            <>
              A sessão de <strong className="text-ink">{deleting.duration_minutes} min</strong> de{" "}
              {subjectById.get(deleting.subject_id)?.name ?? "estudo"} será excluída e{" "}
              <strong className="text-neon-red">{deleting.xp_earned} XP</strong> serão removidos.
            </>
          )
        }
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
