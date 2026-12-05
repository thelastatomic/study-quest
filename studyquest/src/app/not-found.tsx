import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export default function NotFound() {
  return (
    <div className="grid-bg flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <Logo />
      <p className="font-display text-7xl font-bold neon-text">404</p>
      <h1 className="font-display text-xl font-semibold">Fase não encontrada</h1>
      <p className="max-w-sm text-sm text-muted">Essa página não existe. Volte para o dashboard e continue sua jornada.</p>
      <Link
        href="/dashboard"
        className="mt-2 rounded-xl bg-gradient-to-r from-neon-cyan via-neon-violet to-neon-pink px-5 py-2.5 text-sm font-semibold text-bg"
      >
        Voltar ao dashboard
      </Link>
    </div>
  );
}
