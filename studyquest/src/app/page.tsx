"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { Logo } from "@/components/layout/Logo";

export default function Home() {
  const { user, checking } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!checking) router.replace(user ? "/dashboard" : "/login");
  }, [checking, user, router]);

  return (
    <div className="flex min-h-dvh items-center justify-center">
      <Logo className="animate-pulse" />
    </div>
  );
}
