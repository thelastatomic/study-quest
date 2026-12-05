"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, ClipboardList, Plus, SearchX } from "lucide-react";
import type { Task, TaskInput } from "@/lib/types";
import {
  createTask,
  deleteTask,
  getSubjects,
  getTaskCounts,
  getTasks,
  toggleTaskStatus,
  updateTask,
  type TaskFilter,
} from "@/lib/data";
import { useAsync } from "@/lib/useAsync";
import { useToast } from "@/components/providers/ToastProvider";
import { useGame } from "@/components/providers/GameProvider";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { ErrorBox, ListSkeleton, PageHeader } from "@/components/ui/misc";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { TaskFormModal } from "@/components/study/forms";
import { TaskRow } from "@/components/study/TaskRow";
import { TASK_TYPE_LABEL } from "@/lib/gamification";
import { cn, errorMessage } from "@/lib/utils";

const FILTERS: Array<{ value: TaskFilter; label: string; color: string }> = [
  { value: "todas", label: "Todas", color: "#ecebff" },
  { value: "pendente", label: "Pendentes", color: "#22d3ee" },
  { value: "atrasada", label: "Atrasadas", color: "#fb7185" },
  { value: "concluida", label: "Concluídas", color: "#a3e635" },
];

const EMPTY_TEXT: Record<TaskFilter, { title: string; description: string }> = {
  todas: { title: "Nenhuma tarefa cadastrada", description: "Cadastre tarefas, trabalhos e provas para nunca perder um prazo — e ganhar XP ao concluir." },
  pendente: { title: "Nada pendente no prazo", description: "Você não tem tarefas pendentes dentro do prazo. Aproveite ou planeje a próxima!" },
  atrasada: { title: "Nenhuma tarefa atrasada", description: "Tudo em dia. Mandou bem! 🎉" },
  concluida: { title: "Nenhuma tarefa concluída ainda", description: "Conclua uma tarefa para ganhar XP e a conquista “Missão cumprida”." },
};

export default function TasksPage() {
  const toast = useToast();
  const { celebrate } = useGame();
  const [filter, setFilter] = useState<TaskFilter>("todas");
  const [sort, setSort] = useState<"asc" | "desc">("asc");
  const [subjectId, setSubjectId] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);

  const subjectsQ = useAsync(() => getSubjects(), []);
  const tasksQ = useAsync(
    async () => {
      const [tasks, counts] = await Promise.all([getTasks({ filter, sort, subjectId: subjectId || undefined }), getTaskCounts()]);
      return { tasks, counts };
    },
    [filter, sort, subjectId],
  );

  // /tarefas?nova=1 abre direto o formulário (atalho do dashboard)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("nova") === "1") {
      setFormOpen(true);
      window.history.replaceState(null, "", "/tarefas");
    }
  }, []);

  const subjects = subjectsQ.data ?? [];
  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const tasks = tasksQ.data?.tasks ?? [];
  const counts = tasksQ.data?.counts;

  async function handleSubmit(input: TaskInput) {
    if (editing) {
      const { reward } = await updateTask(editing.id, input);
      toast.success("Tarefa atualizada!");
      if (reward.xpDelta !== 0) celebrate(reward);
    } else {
      await createTask(input);
      toast.success(`${TASK_TYPE_LABEL[input.type]} criada!`, "Conclua até o prazo para ganhar XP.");
    }
    setFormOpen(false);
    tasksQ.reload();
  }

  async function handleToggle(task: Task) {
    try {
      const { task: t, reward } = await toggleTaskStatus(task.id);
      celebrate(reward);
      if (t.status === "concluida") toast.success("Missão cumprida!", `"${t.title}" concluída.`);
      else toast.info("Tarefa reaberta", `${-reward.xpDelta} XP removidos.`);
      tasksQ.reload();
    } catch (e) {
      toast.error("Não foi possível atualizar", errorMessage(e));
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      const reward = await deleteTask(deleting.id);
      if (reward.xpDelta !== 0) celebrate(reward);
      toast.success("Tarefa excluída");
      setDeleting(null);
      tasksQ.reload();
    } catch (e) {
      toast.error("Não foi possível excluir", errorMessage(e));
    }
  }

  function openNew() {
    setEditing(null);
    setFormOpen(true);
  }

  return (
    <div>
      <PageHeader
        title="Tarefas e provas"
        subtitle="Tarefa = 25 XP · Trabalho = 40 XP · Prova = 50 XP ao concluir."
        actions={
          <Button onClick={openNew}>
            <Plus className="size-4" /> Nova tarefa
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Filtrar tarefas">
          {FILTERS.map((f) => {
            const active = filter === f.value;
            return (
              <button
                key={f.value}
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.value)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition",
                  active ? "bg-surface-3 text-ink" : "border-line text-muted hover:text-ink",
                )}
                style={active ? { borderColor: `${f.color}88`, boxShadow: `0 0 16px -8px ${f.color}` } : undefined}
              >
                {f.label}
                <span
                  className="rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums"
                  style={{ background: `${f.color}1f`, color: f.color }}
                >
                  {counts ? counts[f.value] : "·"}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <Select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="min-w-0 flex-1 xl:w-48"
            aria-label="Filtrar por matéria"
          >
            <option value="">Todas as matérias</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Button
            variant="secondary"
            onClick={() => setSort((s) => (s === "asc" ? "desc" : "asc"))}
            aria-label={sort === "asc" ? "Ordenado por prazo mais próximo. Inverter" : "Ordenado por prazo mais distante. Inverter"}
            title="Ordenar por prazo"
          >
            {sort === "asc" ? <ArrowUpNarrowWide className="size-4" /> : <ArrowDownWideNarrow className="size-4" />}
            <span className="hidden sm:inline">Prazo {sort === "asc" ? "↑" : "↓"}</span>
          </Button>
        </div>
      </div>

      {tasksQ.error ? (
        <ErrorBox message={tasksQ.error} onRetry={tasksQ.reload} />
      ) : tasksQ.loading ? (
        <ListSkeleton rows={5} />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={subjectId || filter !== "todas" ? SearchX : ClipboardList}
          title={subjectId && filter === "todas" ? "Nenhuma tarefa dessa matéria" : EMPTY_TEXT[filter].title}
          description={EMPTY_TEXT[filter].description}
          color={FILTERS.find((f) => f.value === filter)?.color === "#ecebff" ? "#22d3ee" : FILTERS.find((f) => f.value === filter)?.color}
          action={
            <Button onClick={openNew}>
              <Plus className="size-4" /> Nova tarefa
            </Button>
          }
        />
      ) : (
        <div className="space-y-2">
          {tasks.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              subject={t.subject_id ? subjectById.get(t.subject_id) : undefined}
              onToggle={handleToggle}
              onEdit={(task) => {
                setEditing(task);
                setFormOpen(true);
              }}
              onDelete={setDeleting}
            />
          ))}
        </div>
      )}

      <TaskFormModal open={formOpen} task={editing} subjects={subjects} onClose={() => setFormOpen(false)} onSubmit={handleSubmit} />

      <ConfirmDialog
        open={deleting !== null}
        title="Excluir tarefa?"
        message={
          deleting && (
            <>
              <strong className="text-ink">“{deleting.title}”</strong> será excluída.
              {deleting.status === "concluida" && <> Os {deleting.xp_reward} XP dela serão removidos.</>} Essa ação não pode ser desfeita.
            </>
          )
        }
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
