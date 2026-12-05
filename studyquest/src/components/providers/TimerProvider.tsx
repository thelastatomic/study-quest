"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "./AuthProvider";

interface TimerState {
  subjectId: string;
  startedAt: number; // epoch ms
}

interface TimerApi {
  running: TimerState | null;
  elapsedSeconds: number;
  start: (subjectId: string) => void;
  /** Para o cronômetro e devolve os minutos estudados. */
  stop: () => { subjectId: string; minutes: number } | null;
  cancel: () => void;
  /** Pede para abrir o modal de "Iniciar estudo" (escolha da matéria). */
  requestStart: () => void;
  startRequested: number;
}

const TimerContext = createContext<TimerApi | null>(null);
const keyFor = (userId: string) => `studyquest:timer:${userId}`;

/** Cronômetro persistente: continua contando mesmo trocando de tela ou recarregando a página. */
export function TimerProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [running, setRunning] = useState<TimerState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [startRequested, setStartRequested] = useState(0);

  useEffect(() => {
    if (!user) return;
    try {
      const raw = localStorage.getItem(keyFor(user.id));
      setRunning(raw ? (JSON.parse(raw) as TimerState) : null);
    } catch {
      setRunning(null);
    }
  }, [user]);

  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);

  const persist = useCallback(
    (state: TimerState | null) => {
      if (!user) return;
      if (state) localStorage.setItem(keyFor(user.id), JSON.stringify(state));
      else localStorage.removeItem(keyFor(user.id));
      setRunning(state);
    },
    [user],
  );

  const start = useCallback((subjectId: string) => persist({ subjectId, startedAt: Date.now() }), [persist]);

  const stop = useCallback(() => {
    if (!running) return null;
    const minutes = Math.floor((Date.now() - running.startedAt) / 60000);
    const result = { subjectId: running.subjectId, minutes };
    persist(null);
    return result;
  }, [running, persist]);

  const cancel = useCallback(() => persist(null), [persist]);
  const requestStart = useCallback(() => setStartRequested((n) => n + 1), []);

  const elapsedSeconds = running ? Math.max(0, Math.floor((now - running.startedAt) / 1000)) : 0;

  const value = useMemo(
    () => ({ running, elapsedSeconds, start, stop, cancel, requestStart, startRequested }),
    [running, elapsedSeconds, start, stop, cancel, requestStart, startRequested],
  );

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error("useTimer precisa estar dentro de <TimerProvider>");
  return ctx;
}

export function formatElapsed(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
