"use client";

import { useEffect, useState } from "react";
import { Check, Zap } from "lucide-react";
import type { SessionInput, StudySession, Subject, SubjectInput, Task, TaskInput, TaskType } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { SUBJECT_COLORS, cn, errorMessage } from "@/lib/utils";
import { TASK_TYPE_LABEL, TASK_XP, xpForSession } from "@/lib/gamification";
import { today } from "@/lib/dates";
import { useToast } from "@/components/providers/ToastProvider";

/* =============================== Matéria =============================== */

export function SubjectFormModal({
  open,
  subject,
  onClose,
  onSubmit,
}: {
  open: boolean;
  subject: Subject | null;
  onClose: () => void;
  onSubmit: (input: SubjectInput) => Promise<void>;
}) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [color, setColor] = useState(SUBJECT_COLORS[0]);
  const [hours, setHours] = useState("3");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(subject?.name ?? "");
    setColor(subject?.color ?? SUBJECT_COLORS[Math.floor(Math.random() * SUBJECT_COLORS.length)]);
    setHours(String(subject?.weekly_goal_hours ?? 3));
  }, [open, subject]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({ name, color, weekly_goal_hours: Number(hours.replace(",", ".")) });
    } catch (err) {
      toast.error("Não foi possível salvar", errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={saving}
      title={subject ? "Editar matéria" : "Nova matéria"}
      description="Defina nome, cor e quantas horas por semana você quer estudar."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="subject-form" loading={saving}>
            {subject ? "Salvar alterações" : "Criar matéria"}
          </Button>
        </>
      }
    >
      <form id="subject-form" onSubmit={handleSubmit} className="space-y-4">
        <Field label="Nome">
          {(id) => (
            <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Química" maxLength={40} required />
          )}
        </Field>
        <Field label="Cor">
          {(id) => (
            <div id={id} className="flex flex-wrap items-center gap-2">
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Cor ${c}`}
                  aria-pressed={color === c}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-lg transition hover:scale-110",
                    color === c && "ring-2 ring-white ring-offset-2 ring-offset-surface",
                  )}
                  style={{ background: c, boxShadow: `0 0 14px -2px ${c}` }}
                >
                  {color === c && <Check className="size-4 text-bg" strokeWidth={3} />}
                </button>
              ))}
              <label
                className="relative flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface-2 px-2 text-xs text-muted hover:border-neon-cyan/50"
                title="Escolher outra cor"
              >
                <span className="size-4 rounded" style={{ background: color }} />
                Outra
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  aria-label="Escolher cor personalizada"
                />
              </label>
            </div>
          )}
        </Field>
        <Field label="Meta semanal (horas)" hint="Usada no gráfico do dashboard para comparar com o que você estudou.">
          {(id) => (
            <Input
              id={id}
              type="number"
              min={0}
              max={80}
              step={0.5}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              required
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}

/* =============================== Sessão =============================== */

export function SessionFormModal({
  open,
  session,
  subjects,
  initial,
  title,
  onClose,
  onSubmit,
}: {
  open: boolean;
  session: StudySession | null;
  subjects: Subject[];
  /** Valores iniciais para uma sessão nova (ex.: vindos do cronômetro). */
  initial?: Partial<SessionInput>;
  title?: string;
  onClose: () => void;
  onSubmit: (input: SessionInput) => Promise<void>;
}) {
  const toast = useToast();
  const [subjectId, setSubjectId] = useState("");
  const [date, setDate] = useState(today());
  const [minutes, setMinutes] = useState("30");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSubjectId(session?.subject_id ?? initial?.subject_id ?? subjects[0]?.id ?? "");
    setDate(session?.date ?? initial?.date ?? today());
    setMinutes(String(session?.duration_minutes ?? initial?.duration_minutes ?? 30));
    setNotes(session?.notes ?? initial?.notes ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, session]);

  const xp = xpForSession(Number(minutes) || 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({ subject_id: subjectId, date, duration_minutes: Number(minutes), notes });
    } catch (err) {
      toast.error("Não foi possível salvar", errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={saving}
      title={title ?? (session ? "Editar sessão" : "Registrar sessão")}
      description="Cada 10 minutos de estudo valem 10 XP."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="session-form" loading={saving}>
            {session ? "Salvar alterações" : "Registrar sessão"}
          </Button>
        </>
      }
    >
      <form id="session-form" onSubmit={handleSubmit} className="space-y-4">
        <Field label="Matéria">
          {(id) => (
            <Select id={id} value={subjectId} onChange={(e) => setSubjectId(e.target.value)} required>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data">
            {(id) => <Input id={id} type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />}
          </Field>
          <Field label="Duração (min)">
            {(id) => (
              <Input
                id={id}
                type="number"
                min={1}
                max={720}
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                required
              />
            )}
          </Field>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[15, 25, 30, 45, 60, 90].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMinutes(String(m))}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-xs transition",
                Number(minutes) === m
                  ? "border-neon-cyan/70 bg-neon-cyan/10 text-neon-cyan"
                  : "border-line text-muted hover:border-neon-cyan/40 hover:text-ink",
              )}
            >
              {m} min
            </button>
          ))}
        </div>
        <Field label="Anotação (opcional)">
          {(id) => (
            <Textarea
              id={id}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="O que você estudou? Ex.: exercícios 1 a 10 do capítulo 3"
              maxLength={500}
            />
          )}
        </Field>
        <div className="flex items-center gap-2 rounded-xl border border-neon-lime/30 bg-neon-lime/5 px-3 py-2 text-sm">
          <Zap className="size-4 text-neon-lime" />
          <span className="text-muted">Esta sessão vale</span>
          <span className="font-bold text-neon-lime">{xp} XP</span>
        </div>
      </form>
    </Modal>
  );
}

/* =============================== Tarefa =============================== */

export function TaskFormModal({
  open,
  task,
  subjects,
  onClose,
  onSubmit,
}: {
  open: boolean;
  task: Task | null;
  subjects: Subject[];
  onClose: () => void;
  onSubmit: (input: TaskInput) => Promise<void>;
}) {
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<TaskType>("tarefa");
  const [subjectId, setSubjectId] = useState("");
  const [due, setDue] = useState(today());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? "");
    setType(task?.type ?? "tarefa");
    setSubjectId(task?.subject_id ?? subjects[0]?.id ?? "");
    setDue(task?.due_date ?? today());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({ title, type, subject_id: subjectId || null, due_date: due });
    } catch (err) {
      toast.error("Não foi possível salvar", errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={saving}
      title={task ? "Editar tarefa" : "Nova tarefa ou prova"}
      description="Tarefa = 25 XP · Trabalho = 40 XP · Prova = 50 XP ao concluir."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="task-form" loading={saving}>
            {task ? "Salvar alterações" : "Criar"}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="space-y-4">
        <Field label="Título">
          {(id) => (
            <Input
              id={id}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Lista de exercícios de trigonometria"
              maxLength={80}
              required
            />
          )}
        </Field>
        <Field label="Tipo">
          {(id) => (
            <div id={id} className="grid grid-cols-3 gap-2">
              {(Object.keys(TASK_XP) as TaskType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  aria-pressed={type === t}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-sm transition",
                    type === t
                      ? "border-neon-violet/70 bg-neon-violet/10 text-ink shadow-[0_0_16px_-6px_#a78bfa]"
                      : "border-line text-muted hover:border-neon-violet/40 hover:text-ink",
                  )}
                >
                  <span className="block font-semibold">{TASK_TYPE_LABEL[t]}</span>
                  <span className="text-xs text-neon-lime">+{TASK_XP[t]} XP</span>
                </button>
              ))}
            </div>
          )}
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Matéria">
            {(id) => (
              <Select id={id} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                <option value="">Sem matéria</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Prazo">
            {(id) => <Input id={id} type="date" value={due} onChange={(e) => setDue(e.target.value)} required />}
          </Field>
        </div>
      </form>
    </Modal>
  );
}
