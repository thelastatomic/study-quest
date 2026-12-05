import { Calculator, CircleCheck, Crown, Flame, ListChecks, Rocket, Star, Timer, type LucideIcon } from "lucide-react";
import type { AchievementIcon as IconName } from "@/lib/gamification";

const ICONS: Record<IconName, LucideIcon> = {
  rocket: Rocket,
  flame: Flame,
  calculator: Calculator,
  crown: Crown,
  check: CircleCheck,
  timer: Timer,
  list: ListChecks,
  star: Star,
};

export function AchievementIcon({ name, className, style }: { name: IconName; className?: string; style?: React.CSSProperties }) {
  const Icon = ICONS[name];
  return <Icon className={className} style={style} />;
}
