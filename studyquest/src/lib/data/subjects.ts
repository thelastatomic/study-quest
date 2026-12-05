import type { RewardResult, Subject, SubjectInput } from "../types";
import { normalizeText } from "../gamification";
import { delay, mutate, nowISO, readDB, requireUserId, uid } from "./store";
import { syncProgress } from "./progress";

export interface SubjectWithStats extends Subject {
  total_minutes: number;
  week_minutes: number;
  session_count: number;
}

function validate(input: SubjectInput) {
  const name = input.name.trim();
  if (!name) throw new Error("Dê um nome para a matéria.");
  if (name.length > 40) throw new Error("O nome pode ter no máximo 40 caracteres.");
  if (!/^#[0-9a-fA-F]{6}$/.test(input.color)) throw new Error("Escolha uma cor válida.");
  const hours = Number(input.weekly_goal_hours);
  if (!Number.isFinite(hours) || hours < 0 || hours > 80) throw new Error("A meta semanal deve ficar entre 0 e 80 horas.");
  return { name, color: input.color.toLowerCase(), weekly_goal_hours: Math.round(hours * 2) / 2 };
}

export async function getSubjects(search = ""): Promise<Subject[]> {
  await delay();
  const userId = requireUserId();
  const q = normalizeText(search);
  return readDB()
    .subjects.filter((s) => s.user_id === userId)
    .filter((s) => !q || normalizeText(s.name).includes(q))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export async function getSubjectsWithStats(search = "", weekStart: string): Promise<SubjectWithStats[]> {
  const subjects = await getSubjects(search);
  const userId = requireUserId();
  const sessions = readDB().study_sessions.filter((s) => s.user_id === userId);
  return subjects.map((s) => {
    const mine = sessions.filter((x) => x.subject_id === s.id);
    return {
      ...s,
      session_count: mine.length,
      total_minutes: mine.reduce((a, x) => a + x.duration_minutes, 0),
      week_minutes: mine.filter((x) => x.date >= weekStart).reduce((a, x) => a + x.duration_minutes, 0),
    };
  });
}

export async function createSubject(input: SubjectInput): Promise<Subject> {
  await delay();
  const userId = requireUserId();
  const data = validate(input);
  return mutate((db) => {
    const dup = db.subjects.some((s) => s.user_id === userId && normalizeText(s.name) === normalizeText(data.name));
    if (dup) throw new Error("Você já tem uma matéria com esse nome.");
    const row: Subject = { id: uid(), user_id: userId, ...data, created_at: nowISO() };
    db.subjects.push(row);
    return row;
  });
}

export async function updateSubject(id: string, input: SubjectInput): Promise<Subject> {
  await delay();
  const userId = requireUserId();
  const data = validate(input);
  return mutate((db) => {
    const row = db.subjects.find((s) => s.id === id && s.user_id === userId);
    if (!row) throw new Error("Matéria não encontrada.");
    const dup = db.subjects.some(
      (s) => s.user_id === userId && s.id !== id && normalizeText(s.name) === normalizeText(data.name),
    );
    if (dup) throw new Error("Você já tem uma matéria com esse nome.");
    Object.assign(row, data);
    return row;
  });
}

/** Exclui a matéria e suas sessões (ON DELETE CASCADE); tarefas ficam sem matéria (SET NULL). */
export async function deleteSubject(id: string): Promise<RewardResult> {
  await delay();
  const userId = requireUserId();
  return mutate((db) => {
    const exists = db.subjects.some((s) => s.id === id && s.user_id === userId);
    if (!exists) throw new Error("Matéria não encontrada.");
    db.subjects = db.subjects.filter((s) => s.id !== id);
    db.study_sessions = db.study_sessions.filter((s) => !(s.user_id === userId && s.subject_id === id));
    db.tasks.forEach((t) => {
      if (t.user_id === userId && t.subject_id === id) t.subject_id = null;
    });
    return syncProgress(db, userId);
  });
}
