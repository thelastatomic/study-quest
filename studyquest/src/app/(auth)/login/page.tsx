"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Gamepad2, LogIn } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { errorMessage } from "@/lib/utils";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/data";

export default function LoginPage() {
  const { login, user, checking } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState<"form" | "demo" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!checking && user && !loading) router.replace("/dashboard");
  }, [checking, user, loading, router]);

  async function doLogin(e: string, p: string, kind: "form" | "demo") {
    setError(null);
    setLoading(kind);
    try {
      await login(e, p);
      toast.success("Bem-vindo de volta!", "Bora subir de nível hoje?");
      router.replace("/dashboard");
    } catch (err) {
      setError(errorMessage(err));
      setLoading(null);
    }
  }

  return (
    <div className="animate-slide-up">
      <h1 className="font-display text-3xl font-bold">Entrar</h1>
      <p className="mt-1 text-sm text-muted">Continue sua jornada de estudos.</p>

      <form
        className="mt-8 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          doLogin(email, password, "form");
        }}
      >
        <Field label="E-mail">
          {(id) => (
            <Input
              id={id}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@email.com"
              required
            />
          )}
        </Field>
        <Field label="Senha">
          {(id) => (
            <div className="relative">
              <Input
                id={id}
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-faint hover:text-ink"
                aria-label={show ? "Ocultar senha" : "Mostrar senha"}
              >
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          )}
        </Field>

        {error && (
          <p role="alert" className="rounded-lg border border-neon-red/40 bg-neon-red/10 px-3 py-2 text-sm text-neon-red">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" loading={loading === "form"} disabled={loading !== null}>
          <LogIn className="size-4" /> Entrar
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-faint">
        <span className="h-px flex-1 bg-line" /> ou <span className="h-px flex-1 bg-line" />
      </div>

      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        loading={loading === "demo"}
        disabled={loading !== null}
        onClick={() => {
          setEmail(DEMO_EMAIL);
          setPassword(DEMO_PASSWORD);
          doLogin(DEMO_EMAIL, DEMO_PASSWORD, "demo");
        }}
      >
        <Gamepad2 className="size-4 text-neon-cyan" /> Entrar com a conta demo
      </Button>
      <p className="mt-2 text-center text-xs text-faint">
        Demo: {DEMO_EMAIL} · senha {DEMO_PASSWORD}
      </p>

      <p className="mt-8 text-center text-sm text-muted">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-semibold text-neon-cyan hover:underline">
          Criar conta grátis
        </Link>
      </p>
    </div>
  );
}
