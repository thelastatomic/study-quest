/**
 * "Banco" local do StudyQuest, guardado no localStorage do navegador.
 *
 * Toda a aplicação acessa os dados SOMENTE pelas funções exportadas em
 * src/lib/data/index.ts. Para migrar para o Supabase basta reescrever esses
 * módulos usando o cliente do Supabase: as telas não precisam mudar.
 */
import type { Achievement, Profile, StudySession, Subject, Task } from "../types";

export interface StoredUser {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface LocalDB {
  version: 1;
  users: StoredUser[];
  profiles: Profile[];
  subjects: Subject[];
  study_sessions: StudySession[];
  tasks: Task[];
  achievements: Achievement[];
}

const DB_KEY = "studyquest:db";
const SESSION_KEY = "studyquest:auth";

function emptyDB(): LocalDB {
  return { version: 1, users: [], profiles: [], subjects: [], study_sessions: [], tasks: [], achievements: [] };
}

function assertBrowser() {
  if (typeof window === "undefined") {
    throw new Error("A camada de dados local só funciona no navegador.");
  }
}

export function readDB(): LocalDB {
  assertBrowser();
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (!raw) return emptyDB();
    const parsed = JSON.parse(raw) as LocalDB;
    if (parsed?.version !== 1) return emptyDB();
    return parsed;
  } catch {
    return emptyDB();
  }
}

export function writeDB(db: LocalDB) {
  assertBrowser();
  window.localStorage.setItem(DB_KEY, JSON.stringify(db));
}

/** Executa uma alteração atômica no banco local. */
export function mutate<T>(fn: (db: LocalDB) => T): T {
  const db = readDB();
  const result = fn(db);
  writeDB(db);
  return result;
}

/* ------------------------------ Sessão ------------------------------ */

export function getSessionUserId(): string | null {
  assertBrowser();
  return window.localStorage.getItem(SESSION_KEY);
}

export function setSessionUserId(id: string | null) {
  assertBrowser();
  if (id) window.localStorage.setItem(SESSION_KEY, id);
  else window.localStorage.removeItem(SESSION_KEY);
}

/** Equivalente ao auth.uid() do Supabase: toda consulta filtra por ele. */
export function requireUserId(): string {
  const id = getSessionUserId();
  if (!id) throw new Error("Sessão expirada. Faça login novamente.");
  return id;
}

/* ------------------------------ Utilidades ------------------------------ */

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "id-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function nowISO() {
  return new Date().toISOString();
}

/** Simula a latência de rede (mostra os skeletons como seria com o Supabase). */
export function delay(ms = 280) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

export async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode("studyquest:" + password);
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Ambiente sem crypto.subtle (ex.: http em IP da rede local): hash simples.
  let h = 0;
  for (const b of data) h = (Math.imul(31, h) + b) | 0;
  return "weak-" + (h >>> 0).toString(16);
}
