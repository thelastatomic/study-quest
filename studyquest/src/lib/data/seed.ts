/**
 * Dados de exemplo: 5 matérias, 20 sessões nas últimas 2 semanas,
 * 8 tarefas/provas e conquistas iniciais. As datas são relativas a hoje.
 */
import type { StudySession, Subject, Task, TaskType } from "../types";
import { addDays, today } from "../dates";
import { TASK_XP, xpForSession } from "../gamification";
import { nowISO, uid, type LocalDB } from "./store";
import { syncProgress } from "./progress";

export const DEMO_EMAIL = "demo@studyquest.app";
export const DEMO_PASSWORD = "demo123";

const SUBJECTS: Array<[string, string, number]> = [
  ["Matemática", "#a78bfa", 5],
  ["Português", "#f472b6", 3],
  ["Física", "#22d3ee", 3],
  ["Inglês", "#4ade80", 2],
  ["História", "#fb923c", 2],
];

// [dias atrás, índice da matéria, minutos, anotação]
const SESSIONS: Array<[number, number, number, string]> = [
  [0, 0, 50, "Equações do 2º grau – exercícios 1 a 15"],
  [0, 3, 30, "Vocabulário: phrasal verbs"],
  [1, 2, 60, "Leis de Newton – resumo e exercícios"],
  [1, 1, 40, "Análise sintática: orações coordenadas"],
  [2, 0, 45, "Função afim – lista do livro"],
  [3, 4, 50, "Revolução Industrial – mapa mental"],
  [3, 3, 25, "Listening com podcast"],
  [4, 0, 70, "Revisão para a prova: Bhaskara"],
  [5, 1, 35, "Redação: texto dissertativo-argumentativo"],
  [5, 2, 40, "MRU e MRUV"],
  [6, 4, 45, "Brasil Império – leitura do capítulo 5"],
  [7, 0, 55, "Sistemas de equações"],
  [7, 3, 30, "Simple past x present perfect"],
  [9, 2, 50, "Energia cinética e potencial"],
  [10, 0, 60, "Geometria: áreas de figuras planas"],
  [10, 1, 30, "Leitura: Dom Casmurro, cap. 1 a 5"],
  [11, 4, 40, "Iluminismo"],
  [12, 3, 45, "Reading comprehension"],
  [13, 0, 50, "Porcentagem e juros simples"],
  [13, 2, 35, "Conversão de unidades"],
];

// [título, matéria, tipo, prazo (dias a partir de hoje), concluída?]
const TASKS: Array<[string, number, TaskType, number, boolean]> = [
  ["Lista de exercícios de Bhaskara", 0, "tarefa", -2, false],
  ["Resumo do capítulo 4 – Brasil Império", 4, "tarefa", -1, false],
  ["Prova de Física – Cinemática", 2, "prova", 2, false],
  ["Redação: desigualdade social", 1, "trabalho", 4, false],
  ["Prova de Matemática – Funções", 0, "prova", 7, false],
  ["Cartaz em inglês: My routine", 3, "trabalho", -6, true],
  ["Exercícios de interpretação de texto", 1, "tarefa", -5, true],
  ["Prova de História – Revolução Industrial", 4, "prova", -3, true],
];

export function seedSampleData(db: LocalDB, userId: string) {
  const t = today();
  const created = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString();
  };

  const subjects: Subject[] = SUBJECTS.map(([name, color, weekly_goal_hours], i) => ({
    id: uid(),
    user_id: userId,
    name,
    color,
    weekly_goal_hours,
    created_at: created(20 - i),
  }));

  const sessions: StudySession[] = SESSIONS.map(([daysAgo, si, minutes, notes]) => ({
    id: uid(),
    user_id: userId,
    subject_id: subjects[si].id,
    date: addDays(t, -daysAgo),
    duration_minutes: minutes,
    notes,
    xp_earned: xpForSession(minutes),
    created_at: created(daysAgo),
  }));

  const tasks: Task[] = TASKS.map(([title, si, type, dueIn, done], i) => ({
    id: uid(),
    user_id: userId,
    subject_id: subjects[si].id,
    title,
    type,
    due_date: addDays(t, dueIn),
    status: done ? "concluida" : "pendente",
    xp_reward: TASK_XP[type],
    created_at: created(15 - i),
  }));

  db.subjects.push(...subjects);
  db.study_sessions.push(...sessions);
  db.tasks.push(...tasks);

  // Conquistas já cumpridas pelos dados de exemplo ficam desbloqueadas "no passado".
  syncProgress(db, userId, created(1));
}

export function createProfileRow(db: LocalDB, userId: string, name: string, schoolYear: string) {
  db.profiles.push({
    id: userId,
    name,
    school_year: schoolYear,
    daily_goal_minutes: 90,
    xp: 0,
    level: 1,
    created_at: nowISO(),
  });
}
