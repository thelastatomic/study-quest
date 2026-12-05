import { BookOpen, LayoutDashboard, ListChecks, Timer, Trophy, User } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", short: "Início", icon: LayoutDashboard },
  { href: "/materias", label: "Matérias", short: "Matérias", icon: BookOpen },
  { href: "/sessoes", label: "Sessões", short: "Sessões", icon: Timer },
  { href: "/tarefas", label: "Tarefas e provas", short: "Tarefas", icon: ListChecks },
  { href: "/conquistas", label: "Conquistas", short: "Medalhas", icon: Trophy },
  { href: "/perfil", label: "Perfil", short: "Perfil", icon: User },
] as const;
