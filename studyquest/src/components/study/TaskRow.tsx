"use client";

import { useState } from "react";
import { Check, LoaderCircle, Pencil, Trash2 } from "lucide-react";
import type { Subject, Task } from "@/lib/types";
import { TASK_TYPE_LABEL, isOverdue } from "@/lib/gamification";
import { formatDate, relativeDue } from "@/lib/dates";
import { Badge } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

const TYPE_COLOR = { tarefa: "#22d3ee", trabalho: "#a78bfa", prova: "#f472b6" } as const;

export function TaskRow({
  task,
  subject,
  onToggle,
  onEdit,
  onDelete,
  compact,
}: {
  task: Task;
  subject?: Subject;
  onToggle: (task: Task) => Promise<void>;
  onEdit?: (task: Task) => void;
  onDelete?: (task: Task) => void;
  compact?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const done = task.status === "concluida";
  const overdue = isOverdue(task);

  async function toggle() {
    setBusy(true);
    try {
      await onToggle(task);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={cn(
        "group flex items-center gap-3 rounded-xl border border-line bg-surface-2/60 transition hover:border-neon-violet/30",
        compact ? "p-2.5" : "p-3 sm:p-4",
        done && "opacity-60",
        overdue && "border-neon-red/30",
      )}
    >
      <button
        onClick={toggle}
        disabled={busy}
        aria-label={done ? `Reabrir "${task.title}"` : `Concluir "${task.title}"`}
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-lg border-2 transition",
          done
            ? "border-neon-lime bg-neon-lime text-bg shadow-[0_0_12px_-2px_#a3e635]"
            : "border-faint hover:border-neon-lime hover:bg-neon-lime/10",
        )}
      >
        {busy ? <LoaderCircle className="size-3.5 animate-spin" /> : done && <Check className="size-4" strokeWidth={3} />}
      </button>

      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm font-medium", done && "line-through")}>{task.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
          <Badge color={TYPE_COLOR[task.type]}>{TASK_TYPE_LABEL[task.type]}</Badge>
          {subject && (
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-full" style={{ background: subject.color }} />
              {subject.name}
            </span>
          )}
          <span className={cn("inline-flex items-center", overdue && "font-semibold text-neon-red")}>
            · {overdue ? `Atrasada (${relativeDue(task.due_date)})` : `${formatDate(task.due_date)} · ${relativeDue(task.due_date)}`}
          </span>
        </div>
      </div>

      <span className={cn("hidden shrink-0 text-xs font-bold sm:inline", done ? "text-neon-lime" : "text-faint")}>
        +{task.xp_reward} XP
      </span>

      {(onEdit || onDelete) && (
        <div className="flex shrink-0 gap-0.5">
          {onEdit && (
            <button
              onClick={() => onEdit(task)}
              className="rounded-lg p-2 text-faint transition hover:bg-surface-3 hover:text-neon-cyan"
              aria-label={`Editar "${task.title}"`}
            >
              <Pencil className="size-4" />
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(task)}
              className="rounded-lg p-2 text-faint transition hover:bg-surface-3 hover:text-neon-red"
              aria-label={`Excluir "${task.title}"`}
            >
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
