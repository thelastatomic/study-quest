import type { RewardResult, SessionInput, StudySession } from "../types";
import { xpForSession } from "../gamification";
import { delay, mutate, nowISO, readDB, requireUserId, uid } from "./store";
import { syncProgress } from "./progress";

export interface SessionFilters {
  subjectId?: string;
  from?: string; // YYYY-MM-DD inclusive
  to?: string; // YYYY-MM-DD inclusive
}

function validate(input: SessionInput, userId: string) {
  const db = readDB();
  if (!db.subjects.some((s) => s.id === input.subject_id && s.user_id === userId)) {
    throw new Error("Escolha uma matéria.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error("Informe a data da sessão.");
  const minutes = Math.round(Number(input.duration_minutes));
  if (!Number.isFinite(minutes) || minutes < 1) throw new Error("A duração deve ser de pelo menos 1 minuto.");
  if (minutes > 720) throw new Error("A duração máxima de uma sessão é 12 horas (720 min).");
  const notes = (input.notes ?? "").trim().slice(0, 500);
  return { subject_id: input.subject_id, date: input.date, duration_minutes: minutes, notes };
}

export async function getSessions(filters: SessionFilters = {}): Promise<StudySession[]> {
  await delay();
  const userId = requireUserId();
  return readDB()
    .study_sessions.filter((s) => s.user_id === userId)
    .filter((s) => !filters.subjectId || s.subject_id === filters.subjectId)
    .filter((s) => !filters.from || s.date >= filters.from)
    .filter((s) => !filters.to || s.date <= filters.to)
    .sort((a, b) => (a.date === b.date ? b.created_at.localeCompare(a.created_at) : b.date.localeCompare(a.date)));
}

export async function createSession(input: SessionInput): Promise<{ session: StudySession; reward: RewardResult }> {
  await delay();
  const userId = requireUserId();
  const data = validate(input, userId);
  return mutate((db) => {
    const session: StudySession = {
      id: uid(),
      user_id: userId,
      ...data,
      xp_earned: xpForSession(data.duration_minutes),
      created_at: nowISO(),
    };
    db.study_sessions.push(session);
    return { session, reward: syncProgress(db, userId) };
  });
}

export async function updateSession(id: string, input: SessionInput): Promise<{ session: StudySession; reward: RewardResult }> {
  await delay();
  const userId = requireUserId();
  const data = validate(input, userId);
  return mutate((db) => {
    const session = db.study_sessions.find((s) => s.id === id && s.user_id === userId);
    if (!session) throw new Error("Sessão não encontrada.");
    Object.assign(session, data, { xp_earned: xpForSession(data.duration_minutes) });
    return { session, reward: syncProgress(db, userId) };
  });
}

export async function deleteSession(id: string): Promise<RewardResult> {
  await delay();
  const userId = requireUserId();
  return mutate((db) => {
    const before = db.study_sessions.length;
    db.study_sessions = db.study_sessions.filter((s) => !(s.id === id && s.user_id === userId));
    if (db.study_sessions.length === before) throw new Error("Sessão não encontrada.");
    return syncProgress(db, userId);
  });
}
