"use client";

import { useEffect, useState } from "react";
import { BookOpen, Clock, Pencil, Plus, Search, SearchX, Target, Trash2, X } from "lucide-react";
import type { SubjectInput } from "@/lib/types";
import { createSubject, deleteSubject, getSubjectsWithStats, updateSubject, type SubjectWithStats } from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { useToast } from "@/components/providers/ToastProvider";
import { useGame } from "@/components/providers/GameProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { ErrorBox, PageHeader, ProgressBar, Skeleton } from "@/components/ui/misc";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SubjectFormModal } from "@/components/study/forms";
import { formatMinutes, startOfWeek } from "@/lib/dates";
import { errorMessage } from "@/lib/utils";

export default function SubjectsPage() {
  const toast = useToast();
  const { celebrate } = useGame();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SubjectWithStats | null>(null);
  const [deleting, setDeleting] = useState<SubjectWithStats | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 200);
    return () => clearTimeout(t);
  }, [search]);

  const { data, loading, error, reload } = useAsync(() => getSubjectsWithStats(debounced, startOfWeek()), [debounced]);

  function openNew() {
    setEditing(null);
    setFormOpen(true);
  }

  async function handleSubmit(input: SubjectInput) {
    if (editing) {
      await updateSubject(editing.id, input);
      toast.success("Matéria atualizada!");
    } else {
      await createSubject(input);
      toast.success("Matéria criada!", `${input.name.trim()} entrou na sua jornada.`);
    }
    setFormOpen(false);
    reload();
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      const reward = await deleteSubject(deleting.id);
      toast.success("Matéria excluída", deleting.session_count > 0 ? `${-reward.xpDelta} XP das sessões foram removidos.` : undefined);
      celebrate(reward);
      setDeleting(null);
      reload();
    } catch (e) {
      toast.error("Não foi possível excluir", errorMessage(e));
    }
  }

  return (
    <div>
      <PageHeader
        title="Matérias"
        subtitle="Organize o que você estuda e defina metas semanais."
        actions={
          <Button onClick={openNew}>
            <Plus className="size-4" /> Nova matéria
          </Button>
        }
      />

      <div className="relative mb-5 max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar matéria…"
          className="pr-9 pl-10"
          aria-label="Buscar matéria"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-faint hover:text-ink"
            aria-label="Limpar busca"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading || !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : data.length === 0 ? (
        debounced ? (
          <EmptyState
            icon={SearchX}
            title="Nenhuma matéria encontrada"
            description={`Não achamos nada com "${debounced}". Tente outro nome ou crie essa matéria.`}
            color="#f472b6"
            action={
              <Button variant="secondary" onClick={() => setSearch("")}>
                Limpar busca
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={BookOpen}
            title="Sua estante está vazia"
            description="Cadastre as matérias que você estuda para registrar sessões e acompanhar suas metas."
            action={
              <Button onClick={openNew}>
                <Plus className="size-4" /> Criar primeira matéria
              </Button>
            }
          />
        )
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((s, i) => {
            const goal = s.weekly_goal_hours * 60;
            return (
              <article
                key={s.id}
                className="card card-hover relative animate-slide-up overflow-hidden p-5"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <div className="absolute inset-x-0 top-0 h-1" style={{ background: s.color, boxShadow: `0 0 16px ${s.color}` }} />
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl font-display text-lg font-bold"
                      style={{ background: `${s.color}1f`, color: s.color, boxShadow: `inset 0 0 0 1px ${s.color}55` }}
                    >
                      {s.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-lg font-semibold">{s.name}</h3>
                      <p className="text-xs text-muted">
                        {s.session_count} {s.session_count === 1 ? "sessão" : "sessões"}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-0.5">
                    <button
                      onClick={() => {
                        setEditing(s);
                        setFormOpen(true);
                      }}
                      className="rounded-lg p-2 text-faint transition hover:bg-surface-3 hover:text-neon-cyan"
                      aria-label={`Editar ${s.name}`}
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      onClick={() => setDeleting(s)}
                      className="rounded-lg p-2 text-faint transition hover:bg-surface-3 hover:text-neon-red"
                      aria-label={`Excluir ${s.name}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 text-muted">
                      <Target className="size-3.5" /> Meta da semana
                    </span>
                    <span className="tabular-nums">
                      <span className="font-semibold">{formatMinutes(s.week_minutes)}</span>
                      <span className="text-muted"> / {goal > 0 ? formatMinutes(goal) : "sem meta"}</span>
                    </span>
                  </div>
                  <ProgressBar value={s.week_minutes} max={goal || 1} color={s.color} />
                </div>
                <p className="mt-4 flex items-center gap-1.5 text-xs text-muted">
                  <Clock className="size-3.5" /> Total estudado: <span className="font-semibold text-ink">{formatMinutes(s.total_minutes)}</span>
                </p>
              </article>
            );
          })}
        </div>
      )}

      <SubjectFormModal open={formOpen} subject={editing} onClose={() => setFormOpen(false)} onSubmit={handleSubmit} />

      <ConfirmDialog
        open={deleting !== null}
        title={`Excluir ${deleting?.name ?? "matéria"}?`}
        message={
          deleting && deleting.session_count > 0 ? (
            <>
              As <strong className="text-ink">{deleting.session_count} sessões</strong> dessa matéria também serão excluídas e o XP delas
              será removido. Tarefas ligadas a ela ficam sem matéria. Essa ação não pode ser desfeita.
            </>
          ) : (
            "Essa ação não pode ser desfeita."
          )
        }
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
