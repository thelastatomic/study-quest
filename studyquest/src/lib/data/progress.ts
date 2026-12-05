import type { Achievement, RewardResult } from "../types";
import { ACHIEVEMENTS, earnedAchievementCodes, levelFromXp, totalXp } from "../gamification";
import { nowISO, uid, type LocalDB } from "./store";

/**
 * Recalcula XP/nível do perfil e desbloqueia conquistas novas.
 * No Supabase isso pode virar uma função/trigger no banco.
 */
export function syncProgress(db: LocalDB, userId: string, unlockedAt?: string): RewardResult {
  const profile = db.profiles.find((p) => p.id === userId);
  if (!profile) throw new Error("Perfil não encontrado.");

  const sessions = db.study_sessions.filter((s) => s.user_id === userId);
  const tasks = db.tasks.filter((t) => t.user_id === userId);
  const subjects = db.subjects.filter((s) => s.user_id === userId);

  const previousXp = profile.xp;
  const previousLevel = profile.level;
  profile.xp = totalXp(sessions, tasks);
  profile.level = levelFromXp(profile.xp);

  const owned = new Set(db.achievements.filter((a) => a.user_id === userId).map((a) => a.code));
  const unlocked: Achievement[] = [];
  for (const code of earnedAchievementCodes({ profile, subjects, sessions, tasks })) {
    if (owned.has(code)) continue;
    const def = ACHIEVEMENTS.find((a) => a.code === code)!;
    const row: Achievement = {
      id: uid(),
      user_id: userId,
      code,
      title: def.title,
      description: def.description,
      unlocked_at: unlockedAt ?? nowISO(),
    };
    db.achievements.push(row);
    unlocked.push(row);
  }

  return {
    xpDelta: profile.xp - previousXp,
    previousLevel,
    level: profile.level,
    xp: profile.xp,
    unlocked,
  };
}
