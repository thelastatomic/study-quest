"use client";

import { useId } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  color?: string;
  className?: string;
}

/** Estado vazio ilustrado: "portal" neon com órbitas e ícone central. */
export function EmptyState({ icon: Icon, title, description, action, color = "#22d3ee", className }: EmptyStateProps) {
  const glowId = `glow-${useId().replace(/:/g, "")}`;
  return (
    <div className={cn("card grid-bg flex animate-fade-in flex-col items-center px-6 py-12 text-center", className)}>
      <div className="relative mb-6 size-36">
        <svg viewBox="0 0 160 160" className="absolute inset-0 size-full" aria-hidden>
          <defs>
            <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={color} stopOpacity="0.35" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="80" cy="80" r="78" fill={`url(#${glowId})`} />
          <ellipse cx="80" cy="80" rx="70" ry="26" fill="none" stroke={color} strokeOpacity="0.35" strokeDasharray="4 6" transform="rotate(-20 80 80)" />
          <ellipse cx="80" cy="80" rx="62" ry="20" fill="none" stroke="#f472b6" strokeOpacity="0.3" strokeDasharray="2 5" transform="rotate(25 80 80)" />
          <circle cx="22" cy="58" r="4" fill="#f472b6" opacity="0.8" />
          <circle cx="140" cy="100" r="3" fill={color} opacity="0.9" />
          <rect x="128" y="34" width="8" height="8" rx="2" fill="#a3e635" opacity="0.7" transform="rotate(20 132 38)" />
          <path d="M30 120 l4 -8 l4 8 l-4 8z" fill="#fbbf24" opacity="0.7" />
        </svg>
        <div
          className="absolute inset-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl border bg-surface-2"
          style={{ borderColor: color, boxShadow: `0 0 30px -6px ${color}` }}
        >
          <Icon className="size-8" style={{ color }} />
        </div>
      </div>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
