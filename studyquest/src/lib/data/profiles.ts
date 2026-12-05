import type { Profile, ProfileInput, RewardResult } from "../types";
import { seedSampleData } from "./seed";
import { syncProgress } from "./progress";
import { delay, mutate, readDB, requireUserId } from "./store";

export async function getProfile(): Promise<Profile> {
  await delay(200);
  const userId = requireUserId();
  const p = readDB().profiles.find((x) => x.id === userId);
  if (!p) throw new Error("Perfil não encontrado.");
  return p;
}

export async function updateProfile(input: ProfileInput): Promise<Profile> {
  await delay();
  const userId = requireUserId();
  const name = input.name.trim();
  if (name.length < 2) throw new Error("Informe seu nome.");
  if (name.length > 60) throw new Error("O nome pode ter no máximo 60 caracteres.");
  const goal = Math.round(Number(input.daily_goal_minutes));
  if (!Number.isFinite(goal) || goal < 10 || goal > 720) throw new Error("A meta diária deve ficar entre 10 e 720 minutos.");
  return mutate((db) => {
    const p = db.profiles.find((x) => x.id === userId);
    if (!p) throw new Error("Perfil não encontrado.");
    p.name = name;
    p.school_year = input.school_year.trim() || "Não informado";
    p.daily_goal_minutes = goal;
    return p;
  });
}

/** Apaga todos os dados de estudo do usuário (mantém conta e perfil). */
export async function resetMyData(): Promise<void> {
  await delay();
  const userId = requireUserId();
  mutate((db) => {
    db.subjects = db.subjects.filter((x) => x.user_id !== userId);
    db.study_sessions = db.study_sessions.filter((x) => x.user_id !== userId);
    db.tasks = db.tasks.filter((x) => x.user_id !== userId);
    db.achievements = db.achievements.filter((x) => x.user_id !== userId);
    const p = db.profiles.find((x) => x.id === userId);
    if (p) {
      p.xp = 0;
      p.level = 1;
    }
  });
}

/** Retorna o e-mail da conta logada (no Supabase: auth.getUser()). */
export function getAccountEmail(): string {
  const userId = requireUserId();
  return readDB().users.find((u) => u.id === userId)?.email ?? "";
}

/** Carrega os dados de exemplo para a conta atual (somente se ela não tiver matérias). */
export async function loadSampleData(): Promise<RewardResult> {
  await delay(400);
  const userId = requireUserId();
  return mutate((db) => {
    if (db.subjects.some((s) => s.user_id === userId)) {
      throw new Error("Você já tem matérias cadastradas. Apague seus dados de estudo antes de carregar o exemplo.");
    }
    const p = db.profiles.find((x) => x.id === userId);
    const before = { xp: p?.xp ?? 0, level: p?.level ?? 1 };
    const ownedBefore = new Set(db.achievements.filter((a) => a.user_id === userId).map((a) => a.id));
    seedSampleData(db, userId);
    const after = syncProgress(db, userId);
    return {
      ...after,
      xpDelta: after.xp - before.xp,
      previousLevel: before.level,
      unlocked: db.achievements.filter((a) => a.user_id === userId && !ownedBefore.has(a.id)),
    };
  });
}
