"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Play } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { GameProvider, useGame } from "@/components/providers/GameProvider";
import { TimerProvider, useTimer } from "@/components/providers/TimerProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ProgressBar } from "@/components/ui/misc";
import { Button } from "@/components/ui/Button";
import { levelProgress } from "@/lib/gamification";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { NAV_ITEMS } from "./nav";
import { TimerDock } from "@/components/study/TimerDock";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, checking } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!checking && !user) router.replace("/login");
  }, [checking, user, router]);

  if (checking || !user) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Logo compact className="animate-pulse" />
          <p className="text-sm text-muted">Carregando sua jornada…</p>
        </div>
      </div>
    );
  }

  return (
    <GameProvider key={user.id}>
      <TimerProvider>
        <div className="md:pl-64">
          <Sidebar />
          <MobileHeader />
          <main className="mx-auto w-full max-w-6xl overflow-x-clip px-4 pt-4 pb-28 sm:px-6 md:pt-8 md:pb-12 lg:px-10">{children}</main>
          <BottomNav />
          <TimerDock />
        </div>
      </TimerProvider>
    </GameProvider>
  );
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

function LevelCard() {
  const { profile } = useGame();
  if (!profile) {
    return <div className="skeleton h-[88px] rounded-2xl" />;
  }
  const lp = levelProgress(profile.xp);
  return (
    <Link href="/perfil" className="card card-hover block p-3.5">
      <div className="flex items-center gap-3">
        <div className="relative flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-neon-cyan/25 to-neon-pink/25 font-display text-lg font-bold text-ink ring-1 ring-neon-violet/50">
          {profile.name.charAt(0).toUpperCase()}
          <span className="absolute -right-1.5 -bottom-1.5 rounded-md bg-neon-amber px-1 text-[10px] font-bold text-bg">
            {lp.level}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{profile.name}</p>
          <p className="text-xs text-muted">
            Nível {lp.level} · {profile.xp} XP
          </p>
        </div>
      </div>
      <ProgressBar value={lp.current} max={lp.needed} className="mt-3 h-1.5" />
      <p className="mt-1 text-right text-[10px] text-faint">
        {lp.current}/{lp.needed} XP para o nível {lp.level + 1}
      </p>
    </Link>
  );
}

function Sidebar() {
  const pathname = usePathname();
  const { logout } = useAuth();
  const { running, requestStart } = useTimer();
  const toast = useToast();
  const router = useRouter();
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-surface/70 px-4 py-6 backdrop-blur-xl md:flex">
      <Link href="/dashboard" className="mb-8 px-2">
        <Logo />
      </Link>
      <nav className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                active ? "bg-surface-3 text-ink" : "text-muted hover:bg-surface-2 hover:text-ink",
              )}
            >
              {active && (
                <span className="absolute top-1/2 left-0 h-6 w-1 -translate-y-1/2 rounded-r-full bg-neon-cyan shadow-[0_0_12px_#22d3ee]" />
              )}
              <Icon className={cn("size-[18px]", active ? "text-neon-cyan" : "text-faint group-hover:text-muted")} />
              {item.label}
            </Link>
          );
        })}
        <Button className="mt-4" onClick={requestStart} disabled={!!running}>
          <Play className="size-4" fill="currentColor" /> {running ? "Estudando…" : "Iniciar estudo"}
        </Button>
      </nav>
      <div className="space-y-2">
        <LevelCard />
        <button
          onClick={() => setConfirmLogout(true)}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-faint transition hover:bg-surface-2 hover:text-neon-red"
        >
          <LogOut className="size-4" /> Sair
        </button>
      </div>
      <ConfirmDialog
        open={confirmLogout}
        title="Sair da conta?"
        message="Seus dados continuam salvos neste navegador. Você pode entrar de novo quando quiser."
        confirmLabel="Sair"
        onClose={() => setConfirmLogout(false)}
        onConfirm={async () => {
          await logout();
          toast.info("Você saiu da conta. Até a próxima!");
          router.replace("/login");
        }}
      />
    </aside>
  );
}

function MobileHeader() {
  const { profile } = useGame();
  const lp = profile ? levelProgress(profile.xp) : null;
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-bg/80 px-4 py-3 backdrop-blur-xl md:hidden">
      <Link href="/dashboard" aria-label="Ir para o dashboard">
        <Logo />
      </Link>
      <Link href="/perfil" className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 py-1 pr-1 pl-2.5">
        {lp ? (
          <>
            <span className="text-xs font-semibold text-neon-amber">Nv {lp.level}</span>
            <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-neon-cyan/30 to-neon-pink/30 text-xs font-bold">
              {profile!.name.charAt(0).toUpperCase()}
            </span>
          </>
        ) : (
          <span className="skeleton h-7 w-16" />
        )}
      </Link>
    </header>
  );
}

function BottomNav() {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((i) => i.href !== "/perfil");
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      aria-label="Navegação principal"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition",
                  active ? "text-neon-cyan" : "text-faint",
                )}
              >
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-neon-cyan shadow-[0_0_10px_#22d3ee]" />}
                <Icon className="size-5" />
                {item.short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
