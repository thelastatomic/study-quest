"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  // id único: vários logos podem coexistir (sidebar oculta + cabeçalho mobile)
  const gradientId = `logo-g-${useId().replace(/:/g, "")}`;
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 64 64" className="size-9 shrink-0 drop-shadow-[0_0_10px_#a78bfa80]" aria-hidden>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#22d3ee" />
            <stop offset="0.5" stopColor="#a78bfa" />
            <stop offset="1" stopColor="#f472b6" />
          </linearGradient>
        </defs>
        <path
          d="M32 6 54 18.7v26.6L32 58 10 45.3V18.7Z"
          fill="#0e0d1b"
          stroke={`url(#${gradientId})`}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path d="M35 17 23 36h9l-3 12 12-19h-9Z" fill={`url(#${gradientId})`} />
      </svg>
      {!compact && (
        <span className="font-display text-xl font-bold tracking-tight">
          Study<span className="neon-text">Quest</span>
        </span>
      )}
    </span>
  );
}
