import type { Achievement } from "../types";
import { ACHIEVEMENTS, type AchievementDef } from "../gamification";
import { delay, readDB, requireUserId } from "./store";

export interface AchievementView {
  def: AchievementDef;
  unlocked: Achievement | null;
  progress: { value: number; target: number; label: string };
}

export async function getAchievements(): Promise<Achievement[]> {
  await delay();
  const userId = requireUserId();
  return readDB()
    .achievements.filter((a) => a.user_id === userId)
    .sort((a, b) => b.unlocked_at.localeCompare(a.unlocked_at));
}

/** Catálogo completo com status (bloqueada/desbloqueada) e progresso. */
export async function getAchievementsOverview(): Promise<AchievementView[]> {
  await delay();
  const userId = requireUserId();
  const db = readDB();
  const profile = db.profiles.find((p) => p.id === userId);
  if (!profile) throw new Error("Perfil não encontrado.");
  const ctx = {
    profile,
    subjects: db.subjects.filter((s) => s.user_id === userId),
    sessions: db.study_sessions.filter((s) => s.user_id === userId),
    tasks: db.tasks.filter((t) => t.user_id === userId),
  };
  const mine = db.achievements.filter((a) => a.user_id === userId);
  return ACHIEVEMENTS.map((def) => ({
    def,
    unlocked: mine.find((a) => a.code === def.code) ?? null,
    progress: def.progress(ctx),
  }));
}
