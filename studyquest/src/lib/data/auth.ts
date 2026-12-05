/**
 * Autenticação simulada (localStorage).
 * Mesma "forma" do Supabase Auth: signIn, signUp, signOut, getCurrentUser.
 * Ao migrar, troque por supabase.auth.signInWithPassword / signUp / signOut / getUser.
 */
import type { AuthUser } from "../types";
import { delay, getSessionUserId, hashPassword, mutate, nowISO, readDB, setSessionUserId, uid } from "./store";
import { DEMO_EMAIL, DEMO_PASSWORD, createProfileRow, seedSampleData } from "./seed";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Garante que a conta de demonstração exista (com dados de exemplo). */
export async function ensureDemoAccount() {
  const db = readDB();
  if (db.users.some((u) => u.email === DEMO_EMAIL)) return;
  const password_hash = await hashPassword(DEMO_PASSWORD);
  mutate((d) => {
    if (d.users.some((u) => u.email === DEMO_EMAIL)) return;
    const id = uid();
    d.users.push({ id, email: DEMO_EMAIL, password_hash, created_at: nowISO() });
    createProfileRow(d, id, "Lucas Andrade", "1º ano do Ensino Médio");
    seedSampleData(d, id);
  });
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const id = getSessionUserId();
  if (!id) return null;
  const user = readDB().users.find((u) => u.id === id);
  if (!user) {
    setSessionUserId(null);
    return null;
  }
  return { id: user.id, email: user.email };
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  await ensureDemoAccount();
  await delay(450);
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_RE.test(normalized)) throw new Error("Informe um e-mail válido.");
  if (!password) throw new Error("Informe sua senha.");
  const user = readDB().users.find((u) => u.email === normalized);
  const hash = await hashPassword(password);
  if (!user || user.password_hash !== hash) throw new Error("E-mail ou senha incorretos.");
  setSessionUserId(user.id);
  return { id: user.id, email: user.email };
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
  school_year: string;
  withSampleData: boolean;
}

export async function signUp(input: SignUpInput): Promise<AuthUser> {
  await delay(500);
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (name.length < 2) throw new Error("Informe seu nome.");
  if (!EMAIL_RE.test(email)) throw new Error("Informe um e-mail válido.");
  if (input.password.length < 6) throw new Error("A senha precisa ter pelo menos 6 caracteres.");
  if (readDB().users.some((u) => u.email === email)) throw new Error("Já existe uma conta com esse e-mail.");

  const password_hash = await hashPassword(input.password);
  const id = uid();
  mutate((db) => {
    db.users.push({ id, email, password_hash, created_at: nowISO() });
    createProfileRow(db, id, name, input.school_year.trim() || "Não informado");
    if (input.withSampleData) seedSampleData(db, id);
  });
  setSessionUserId(id);
  return { id, email };
}

export async function signOut() {
  await delay(150);
  setSessionUserId(null);
}

export { DEMO_EMAIL, DEMO_PASSWORD };
