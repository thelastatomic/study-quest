"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Rocket } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { errorMessage } from "@/lib/utils";
import { SCHOOL_YEARS } from "@/lib/schoolYears";

export default function SignUpPage() {
  const { register, user, checking } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [schoolYear, setSchoolYear] = useState(SCHOOL_YEARS[4]);
  const [withSample, setWithSample] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!checking && user && !loading) router.replace("/dashboard");
  }, [checking, user, loading, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register({ name, email, password, school_year: schoolYear, withSampleData: withSample });
      toast.success("Conta criada!", "Sua aventura começa agora. 🎮");
      router.replace("/dashboard");
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <div className="animate-slide-up">
      <h1 className="font-display text-3xl font-bold">Criar conta</h1>
      <p className="mt-1 text-sm text-muted">Leva menos de um minuto.</p>

      <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
        <Field label="Nome">
          {(id) => (
            <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Como quer ser chamado?" autoComplete="name" required />
          )}
        </Field>
        <Field label="E-mail">
          {(id) => (
            <Input id={id} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" autoComplete="email" required />
          )}
        </Field>
        <Field label="Série">
          {(id) => (
            <Select id={id} value={schoolYear} onChange={(e) => setSchoolYear(e.target.value)}>
              {SCHOOL_YEARS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Senha" hint="Mínimo de 6 caracteres.">
          {(id) => (
            <Input
              id={id}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              autoComplete="new-password"
              minLength={6}
              required
            />
          )}
        </Field>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface-2 p-3 text-sm">
          <input
            type="checkbox"
            checked={withSample}
            onChange={(e) => setWithSample(e.target.checked)}
            className="mt-0.5 size-4 accent-[#22d3ee]"
          />
          <span>
            <span className="font-medium">Começar com dados de exemplo</span>
            <span className="block text-xs text-muted">5 matérias, sessões das últimas 2 semanas e algumas tarefas para explorar.</span>
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-lg border border-neon-red/40 bg-neon-red/10 px-3 py-2 text-sm text-neon-red">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" loading={loading}>
          <Rocket className="size-4" /> Criar conta e começar
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted">
        Já tem conta?{" "}
        <Link href="/login" className="font-semibold text-neon-cyan hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
