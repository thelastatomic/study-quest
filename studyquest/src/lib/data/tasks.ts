import type { RewardResult, Task, TaskInput } from "../types";
import { TASK_XP, isOverdue } from "../gamification";
import { today } from "../dates";
import { delay, mutate, nowISO, readDB, requireUserId, uid } from "./store";
import { syncProgress } from "./progress";

export type TaskFilter = "todas" | "pendente" | "concluida" | "atrasada";

export interface TaskQuery {
  filter?: TaskFilter;
  sort?: "asc" | "desc";
  subjectId?: string;
}

function validate(input: TaskInput, userId: string) {
  const title = input.title.trim();
  if (!title) throw new Error("Dê um título para a tarefa.");
  if (title.length > 80) throw new Error("O título pode ter no máximo 80 caracteres.");
  if (!["tarefa", "prova", "trabalho"].includes(input.type)) throw new Error("Tipo inválido.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.due_date)) throw new Error("Informe o prazo.");
  const subject_id = input.subject_id || null;
  if (subject_id && !readDB().subjects.some((s) => s.id === subject_id && s.user_id === userId)) {
    throw new Error("Matéria inválida.");
  }
  return { title, type: input.type, due_date: input.due_date, subject_id };
}

export async function getTasks(query: TaskQuery = {}): Promise<Task[]> {
  await delay();
  const userId = requireUserId();
  const t = today();
  const { filter = "todas", sort = "asc", subjectId } = query;
  const dir = sort === "asc" ? 1 : -1;
  return readDB()
    .tasks.filter((x) => x.user_id === userId)
    .filter((x) => !subjectId || x.subject_id === subjectId)
    .filter((x) => {
      if (filter === "pendente") return x.status === "pendente" && !isOverdue(x, t);
      if (filter === "atrasada") return isOverdue(x, t);
      if (filter === "concluida") return x.status === "concluida";
      return true;
    })
    .sort((a, b) => dir * a.due_date.localeCompare(b.due_date) || a.title.localeCompare(b.title, "pt-BR"));
}

export async function getTaskCounts() {
  const userId = requireUserId();
  const t = today();
  const tasks = readDB().tasks.filter((x) => x.user_id === userId);
  return {
    todas: tasks.length,
    pendente: tasks.filter((x) => x.status === "pendente" && !isOverdue(x, t)).length,
    atrasada: tasks.filter((x) => isOverdue(x, t)).length,
    concluida: tasks.filter((x) => x.status === "concluida").length,
  } satisfies Record<TaskFilter, number>;
}

export async function createTask(input: TaskInput): Promise<Task> {
  await delay();
  const userId = requireUserId();
  const data = validate(input, userId);
  return mutate((db) => {
    const row: Task = {
      id: uid(),
      user_id: userId,
      ...data,
      status: "pendente",
      xp_reward: TASK_XP[data.type],
      created_at: nowISO(),
    };
    db.tasks.push(row);
    return row;
  });
}

export async function updateTask(id: string, input: TaskInput): Promise<{ task: Task; reward: RewardResult }> {
  await delay();
  const userId = requireUserId();
  const data = validate(input, userId);
  return mutate((db) => {
    const row = db.tasks.find((x) => x.id === id && x.user_id === userId);
    if (!row) throw new Error("Tarefa não encontrada.");
    Object.assign(row, data, { xp_reward: TASK_XP[data.type] });
    return { task: row, reward: syncProgress(db, userId) };
  });
}

/** Alterna entre pendente e concluída. Concluir dá XP; reabrir remove o XP. */
export async function toggleTaskStatus(id: string): Promise<{ task: Task; reward: RewardResult }> {
  await delay(200);
  const userId = requireUserId();
  return mutate((db) => {
    const row = db.tasks.find((x) => x.id === id && x.user_id === userId);
    if (!row) throw new Error("Tarefa não encontrada.");
    row.status = row.status === "concluida" ? "pendente" : "concluida";
    return { task: row, reward: syncProgress(db, userId) };
  });
}

export async function deleteTask(id: string): Promise<RewardResult> {
  await delay();
  const userId = requireUserId();
  return mutate((db) => {
    const before = db.tasks.length;
    db.tasks = db.tasks.filter((x) => !(x.id === id && x.user_id === userId));
    if (db.tasks.length === before) throw new Error("Tarefa não encontrada.");
    return syncProgress(db, userId);
  });
}
