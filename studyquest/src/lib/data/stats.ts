import type { Achievement, Profile, Subject, Task } from "../types";
import { addDays, startOfWeek, today } from "../dates";
import { currentStreak, gameMinutesFor, isOverdue } from "../gamification";
import { delay, readDB, requireUserId } from "./store";

export interface DashboardData {
  profile: Profile;
  streak: number;
  todayMinutes: number;
  weekMinutes: number;
  gameMinutesToday: number;
  gameMinutesWeek: number;
  weekBySubject: Array<{ subject: Subject; minutes: number; goalMinutes: number }>;
  last7Days: Array<{ date: string; minutes: number }>;
  upcomingTasks: Task[];
  overdueCount: number;
  subjects: Subject[];
  recentAchievements: Achievement[];
}

export async function getDashboardData(): Promise<DashboardData> {
  await delay(350);
  const userId = requireUserId();
  const db = readDB();
  const profile = db.profiles.find((p) => p.id === userId);
  if (!profile) throw new Error("Perfil não encontrado.");

  const t = today();
  const weekStart = startOfWeek(t);
  const subjects = db.subjects
    .filter((s) => s.user_id === userId)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const sessions = db.study_sessions.filter((s) => s.user_id === userId);
  const tasks = db.tasks.filter((x) => x.user_id === userId);

  const sum = (list: typeof sessions) => list.reduce((a, s) => a + s.duration_minutes, 0);
  const todayMinutes = sum(sessions.filter((s) => s.date === t));
  const weekSessions = sessions.filter((s) => s.date >= weekStart && s.date <= t);
  const weekMinutes = sum(weekSessions);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(t, i - 6);
    return { date, minutes: sum(sessions.filter((s) => s.date === date)) };
  });

  return {
    profile,
    streak: currentStreak(sessions, t),
    todayMinutes,
    weekMinutes,
    gameMinutesToday: gameMinutesFor(todayMinutes),
    gameMinutesWeek: gameMinutesFor(weekMinutes),
    weekBySubject: subjects.map((subject) => ({
      subject,
      minutes: sum(weekSessions.filter((s) => s.subject_id === subject.id)),
      goalMinutes: subject.weekly_goal_hours * 60,
    })),
    last7Days,
    upcomingTasks: tasks
      .filter((x) => x.status === "pendente")
      .sort((a, b) => a.due_date.localeCompare(b.due_date))
      .slice(0, 5),
    overdueCount: tasks.filter((x) => isOverdue(x, t)).length,
    subjects,
    recentAchievements: db.achievements
      .filter((a) => a.user_id === userId)
      .sort((a, b) => b.unlocked_at.localeCompare(a.unlocked_at))
      .slice(0, 3),
  };
}
