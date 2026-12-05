import { Gamepad2, Trophy, Zap } from "lucide-react";
import { Logo } from "@/components/layout/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <section className="grid-bg relative hidden overflow-hidden border-r border-line lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute -top-32 -left-32 size-96 rounded-full bg-neon-violet/20 blur-3xl" />
        <div className="absolute -right-24 -bottom-24 size-96 rounded-full bg-neon-cyan/15 blur-3xl" />
        <Logo className="relative" />
        <div className="relative max-w-md">
          <h2 className="font-display text-4xl leading-tight font-bold">
            Estudar também pode ser <span className="neon-text">um jogo.</span>
          </h2>
          <p className="mt-4 text-muted">
            Registre suas sessões, ganhe XP, suba de nível, desbloqueie conquistas e libere tempo de videogame sem culpa.
          </p>
          <ul className="mt-8 space-y-4">
            {[
              { icon: Zap, color: "#a3e635", text: "10 minutos de estudo = 10 XP" },
              { icon: Gamepad2, color: "#22d3ee", text: "1 hora de estudo = 30 minutos de game" },
              { icon: Trophy, color: "#fbbf24", text: "Medalhas por sequência, horas e níveis" },
            ].map(({ icon: Icon, color, text }) => (
              <li key={text} className="flex items-center gap-3">
                <span
                  className="flex size-10 items-center justify-center rounded-xl border bg-surface"
                  style={{ borderColor: `${color}66`, boxShadow: `0 0 20px -8px ${color}` }}
                >
                  <Icon className="size-5" style={{ color }} />
                </span>
                <span className="text-sm">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-faint">StudyQuest · planner de estudos gamificado</p>
      </section>
      <section className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <Logo className="mb-8 lg:hidden" />
          {children}
        </div>
      </section>
    </div>
  );
}
