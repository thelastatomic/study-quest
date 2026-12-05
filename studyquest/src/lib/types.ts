/**
 * Tipos espelhando as tabelas previstas no Supabase (ver supabase/schema.sql).
 * Todos os registros carregam user_id para funcionar com Row Level Security.
 */

export type UUID = string;
/** Data no formato YYYY-MM-DD (fuso local). */
export type ISODate = string;
/** Data/hora ISO 8601 completa. */
export type ISODateTime = string;

export interface Profile {
  id: UUID; // = auth.users.id
  name: string;
  school_year: string;
  daily_goal_minutes: number;
  xp: number;
  level: number;
  created_at: ISODateTime;
}

export interface Subject {
  id: UUID;
  user_id: UUID;
  name: string;
  color: string; // hex, ex: #22d3ee
  weekly_goal_hours: number;
  created_at: ISODateTime;
}

export interface StudySession {
  id: UUID;
  user_id: UUID;
  subject_id: UUID;
  date: ISODate;
  duration_minutes: number;
  notes: string;
  xp_earned: number;
  created_at: ISODateTime;
}

export type TaskType = "tarefa" | "prova" | "trabalho";
export type TaskStatus = "pendente" | "concluida";

export interface Task {
  id: UUID;
  user_id: UUID;
  subject_id: UUID | null;
  title: string;
  type: TaskType;
  due_date: ISODate;
  status: TaskStatus;
  xp_reward: number;
  created_at: ISODateTime;
}

export type AchievementCode =
  | "first_session"
  | "streak_7"
  | "math_10h"
  | "level_5"
  | "first_task"
  | "marathon"
  | "tasks_10"
  | "level_10";

export interface Achievement {
  id: UUID;
  user_id: UUID;
  code: AchievementCode;
  title: string;
  description: string;
  unlocked_at: ISODateTime;
}

/* ---------- Inputs (o que a UI envia para a camada de dados) ---------- */

export type SubjectInput = Pick<Subject, "name" | "color" | "weekly_goal_hours">;
export type SessionInput = Pick<StudySession, "subject_id" | "date" | "duration_minutes" | "notes">;
export type TaskInput = Pick<Task, "subject_id" | "title" | "type" | "due_date">;
export type ProfileInput = Pick<Profile, "name" | "school_year" | "daily_goal_minutes">;

/** Resultado de toda mutação que pode alterar XP: alimenta as animações. */
export interface RewardResult {
  xpDelta: number;
  previousLevel: number;
  level: number;
  xp: number;
  unlocked: Achievement[];
}

export interface AuthUser {
  id: UUID;
  email: string;
}
