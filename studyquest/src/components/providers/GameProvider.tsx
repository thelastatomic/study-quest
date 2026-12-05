"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Crown, Gamepad2, Sparkles } from "lucide-react";
import type { Profile, RewardResult } from "@/lib/types";
import { getProfile } from "@/lib/data";
import { useToast } from "./ToastProvider";
import { Button } from "@/components/ui/Button";

interface GameApi {
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  /** Mostra animações de XP / level up / conquistas para o resultado de uma mutação. */
  celebrate: (reward: RewardResult) => void;
  /** Incrementa sempre que o progresso muda (telas podem recarregar ao observar). */
  progressVersion: number;
}

const GameContext = createContext<GameApi | null>(null);

interface FloatingXp {
  id: number;
  amount: number;
}

const CONFETTI_COLORS = ["#22d3ee", "#a78bfa", "#f472b6", "#a3e635", "#fbbf24"];

export function GameProvider({ children }: { children: React.ReactNode }) {
  const toast = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [floating, setFloating] = useState<FloatingXp[]>([]);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [progressVersion, setProgressVersion] = useState(0);
  const nextId = useRef(1);

  const refreshProfile = useCallback(async () => {
    try {
      setProfile(await getProfile());
    } catch {
      /* sessão pode ter expirado: o guard de rota cuida disso */
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    if (levelUp === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") setLevelUp(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [levelUp]);

  const celebrate = useCallback(
    (reward: RewardResult) => {
      setProgressVersion((v) => v + 1);
      setProfile((p) => (p ? { ...p, xp: reward.xp, level: reward.level } : p));

      if (reward.xpDelta > 0) {
        const id = nextId.current++;
        setFloating((f) => [...f, { id, amount: reward.xpDelta }]);
        setTimeout(() => setFloating((f) => f.filter((x) => x.id !== id)), 1700);
      }
      if (reward.level > reward.previousLevel) {
        setTimeout(() => setLevelUp(reward.level), reward.xpDelta > 0 ? 700 : 0);
      }
      reward.unlocked.forEach((a, i) => {
        setTimeout(() => toast.achievement(a.title, a.description), 900 + i * 400);
      });
    },
    [toast],
  );

  const value = useMemo(
    () => ({ profile, refreshProfile, celebrate, progressVersion }),
    [profile, refreshProfile, celebrate, progressVersion],
  );

  return (
    <GameContext.Provider value={value}>
      {children}

      {/* +XP flutuante */}
      <div className="pointer-events-none fixed inset-x-0 top-1/3 z-[90]">
        {floating.map((f) => (
          <div
            key={f.id}
            className="absolute left-1/2 animate-float-up rounded-full border border-neon-lime/60 bg-bg/80 px-5 py-2 font-display text-3xl font-bold text-neon-lime shadow-[0_0_40px_-4px_#a3e635] backdrop-blur"
          >
            +{f.amount} XP
          </div>
        ))}
      </div>

      {/* Level up */}
      {levelUp !== null && (
        <div
          className="fixed inset-0 z-[95] flex animate-fade-in items-center justify-center bg-bg/80 p-6 backdrop-blur-md"
          onClick={() => setLevelUp(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Você subiu para o nível ${levelUp}`}
        >
          <div className="relative flex flex-col items-center text-center" onClick={(e) => e.stopPropagation()}>
            {Array.from({ length: 28 }).map((_, i) => {
              const angle = (i / 28) * Math.PI * 2;
              const dist = 140 + (i % 4) * 40;
              return (
                <span
                  key={i}
                  className="absolute top-24 left-1/2 size-2.5 animate-confetti rounded-sm"
                  style={
                    {
                      background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                      "--dx": `${Math.cos(angle) * dist}px`,
                      "--dy": `${Math.sin(angle) * dist}px`,
                      animationDelay: `${(i % 5) * 40}ms`,
                    } as React.CSSProperties
                  }
                />
              );
            })}
            <div className="relative mb-6 animate-level-burst">
              <div className="absolute inset-0 animate-spin-slow rounded-full bg-[conic-gradient(from_0deg,#22d3ee,#a78bfa,#f472b6,#a3e635,#22d3ee)] opacity-70 blur-xl" />
              <div className="relative flex size-44 flex-col items-center justify-center rounded-full border-2 border-neon-amber/70 bg-surface shadow-[0_0_60px_-10px_#fbbf24]">
                <Crown className="mb-1 size-8 text-neon-amber" />
                <span className="text-xs font-bold tracking-[0.3em] text-muted uppercase">Nível</span>
                <span className="font-display text-6xl leading-none font-bold text-ink">{levelUp}</span>
              </div>
            </div>
            <p className="flex items-center gap-2 font-display text-4xl font-bold">
              <Sparkles className="size-7 text-neon-amber" />
              <span className="neon-text">LEVEL UP!</span>
              <Sparkles className="size-7 text-neon-amber" />
            </p>
            <p className="mt-2 max-w-xs text-sm text-muted">
              Você chegou ao nível {levelUp}. Continue assim — cada sessão te deixa mais perto do próximo!
            </p>
            <Button className="mt-6" onClick={() => setLevelUp(null)}>
              <Gamepad2 className="size-4" /> Continuar a jornada
            </Button>
          </div>
        </div>
      )}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame precisa estar dentro de <GameProvider>");
  return ctx;
}
