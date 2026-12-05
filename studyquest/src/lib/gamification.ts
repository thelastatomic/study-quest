/**
 * Regras de gamificação do StudyQuest (funções puras, sem I/O).
 */
import type { AchievementCode, Profile, StudySession, Subject, Task, TaskType } from "./types";
import { addDays, today } from "./dates";

export const XP_PER_LEVEL = 500;
/** 1h de estudo = 30 min de game. */
export const GAME_MINUTES_PER_STUDY_MINUTE = 0.5;

export const TASK_XP: Record<TaskType, number> = {
  tarefa: 25,
  trabalho: 40,
  prova: 50,
};

export const TASK_TYPE_LABEL: Record<TaskType, string> = {
  tarefa: "Tarefa",
  trabalho: "Trabalho",
  prova: "Prova",
};

/** Cada 10 minutos completos = 10 XP. */
export function xpForSession(durationMinutes: number): number {
  return Math.floor(Math.max(0, durationMinutes) / 10) * 10;
}

export function levelFromXp(xp: number): number {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1;
}

/** Progresso dentro do nível atual. */
export function levelProgress(xp: number) {
  const level = levelFromXp(xp);
  const base = (level - 1) * XP_PER_LEVEL;
  const current = xp - base;
  return { level, current, needed: XP_PER_LEVEL, percent: Math.min(100, (current / XP_PER_LEVEL) * 100) };
}

/** XP total = sessões + tarefas concluídas. Mantém o perfil consistente após editar/excluir. */
export function totalXp(sessions: StudySession[], tasks: Task[]): number {
  const s = sessions.reduce((acc, x) => acc + x.xp_earned, 0);
  const t = tasks.filter((x) => x.status === "concluida").reduce((acc, x) => acc + x.xp_reward, 0);
  return s + t;
}

export function gameMinutesFor(studyMinutes: number): number {
  return Math.floor(studyMinutes * GAME_MINUTES_PER_STUDY_MINUTE);
}

/** Sequência atual de dias consecutivos com estudo (vale a partir de hoje ou de ontem). */
export function currentStreak(sessions: StudySession[], ref = today()): number {
  const days = new Set(sessions.map((s) => s.date));
  let cursor = days.has(ref) ? ref : addDays(ref, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Maior sequência de dias consecutivos em todo o histórico. */
export function bestStreak(sessions: StudySession[]): number {
  const days = [...new Set(sessions.map((s) => s.date))].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

export function isOverdue(task: Task, ref = today()): boolean {
  return task.status === "pendente" && task.due_date < ref;
}

export const normalizeText = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/* ------------------------------ Conquistas ------------------------------ */

export interface AchievementContext {
  profile: Profile;
  subjects: Subject[];
  sessions: StudySession[];
  tasks: Task[];
}

export type AchievementIcon = "rocket" | "flame" | "calculator" | "crown" | "check" | "timer" | "list" | "star";

export interface AchievementDef {
  code: AchievementCode;
  title: string;
  description: string;
  icon: AchievementIcon;
  color: string;
  /** Progresso atual e alvo, para exibir barra nas conquistas bloqueadas. */
  progress: (ctx: AchievementContext) => { value: number; target: number; label: string };
}

const mathMinutes = (ctx: AchievementContext) => {
  const ids = new Set(ctx.subjects.filter((s) => normalizeText(s.name) === "matematica").map((s) => s.id));
  return ctx.sessions.filter((s) => ids.has(s.subject_id)).reduce((a, s) => a + s.duration_minutes, 0);
};

const doneTasks = (ctx: AchievementContext) => ctx.tasks.filter((t) => t.status === "concluida").length;

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    code: "first_session",
    title: "Primeira sessão",
    description: "Registre sua primeira sessão de estudo.",
    icon: "rocket",
    color: "#22d3ee",
    progress: (c) => {
      const v = Math.min(1, c.sessions.length);
      return { value: v, target: 1, label: `${v}/1 sessão` };
    },
  },
  {
    code: "streak_7",
    title: "7 dias seguidos",
    description: "Estude 7 dias consecutivos.",
    icon: "flame",
    color: "#fb923c",
    progress: (c) => {
      const v = Math.min(7, bestStreak(c.sessions));
      return { value: v, target: 7, label: `${v}/7 dias` };
    },
  },
  {
    code: "math_10h",
    title: "10 horas de Matemática",
    description: "Acumule 10 horas estudando Matemática.",
    icon: "calculator",
    color: "#a78bfa",
    progress: (c) => {
      const v = Math.min(600, mathMinutes(c));
      return { value: v, target: 600, label: `${(v / 60).toFixed(1).replace(".", ",")}/10 h` };
    },
  },
  {
    code: "level_5",
    title: "Nível 5",
    description: "Alcance o nível 5 (2.000 XP).",
    icon: "crown",
    color: "#facc15",
    progress: (c) => {
      const v = Math.min(5, c.profile.level);
      return { value: v, target: 5, label: `Nível ${v}/5` };
    },
  },
  {
    code: "first_task",
    title: "Missão cumprida",
    description: "Conclua sua primeira tarefa, trabalho ou prova.",
    icon: "check",
    color: "#4ade80",
    progress: (c) => {
      const v = Math.min(1, doneTasks(c));
      return { value: v, target: 1, label: `${v}/1 concluída` };
    },
  },
  {
    code: "marathon",
    title: "Maratonista",
    description: "Faça uma única sessão de 2 horas ou mais.",
    icon: "timer",
    color: "#f472b6",
    progress: (c) => {
      const v = Math.min(120, c.sessions.reduce((m, s) => Math.max(m, s.duration_minutes), 0));
      return { value: v, target: 120, label: `${v}/120 min` };
    },
  },
  {
    code: "tasks_10",
    title: "Caçador de tarefas",
    description: "Conclua 10 tarefas, trabalhos ou provas.",
    icon: "list",
    color: "#34d399",
    progress: (c) => {
      const v = Math.min(10, doneTasks(c));
      return { value: v, target: 10, label: `${v}/10 concluídas` };
    },
  },
  {
    code: "level_10",
    title: "Lenda dos estudos",
    description: "Alcance o nível 10 (4.500 XP).",
    icon: "star",
    color: "#e879f9",
    progress: (c) => {
      const v = Math.min(10, c.profile.level);
      return { value: v, target: 10, label: `Nível ${v}/10` };
    },
  },
];

export function getAchievementDef(code: AchievementCode) {
  return ACHIEVEMENTS.find((a) => a.code === code);
}

/** Códigos cujos critérios estão cumpridos agora. */
export function earnedAchievementCodes(ctx: AchievementContext): AchievementCode[] {
  return ACHIEVEMENTS.filter((a) => {
    const p = a.progress(ctx);
    return p.value >= p.target;
  }).map((a) => a.code);
}
