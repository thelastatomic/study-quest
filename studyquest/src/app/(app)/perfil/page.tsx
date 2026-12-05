"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Database, LogOut, Mail, RotateCcw, Save, Sparkles, Zap } from "lucide-react";
import { getAccountEmail, loadSampleData, resetMyData, updateProfile } from "@/lib/data";
import { useAuth } from "@/components/providers/AuthProvider";
import { useGame } from "@/components/providers/GameProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { PageHeader, ProgressBar, Skeleton } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { levelProgress } from "@/lib/gamification";
import { formatMinutes } from "@/lib/dates";
import { SCHOOL_YEARS } from "@/lib/schoolYears";
import { errorMessage } from "@/lib/utils";

export default function ProfilePage() {
  const { profile, refreshProfile, celebrate } = useGame();
  const { logout } = useAuth();
  const toast = useToast();
  const router = useRouter();

  const [name, setName] = useState("");
  const [schoolYear, setSchoolYear] = useState("");
  const [goal, setGoal] = useState("90");
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState("");
  const [confirm, setConfirm] = useState<"reset" | "logout" | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name);
    setSchoolYear(profile.school_year);
    setGoal(String(profile.daily_goal_minutes));
    // carrega só quando o perfil chega (ou troca de usuário)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  useEffect(() => {
    try {
      setEmail(getAccountEmail());
    } catch {
      /* sem sessão */
    }
  }, []);

  if (!profile) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  const lp = levelProgress(profile.xp);
  const years = SCHOOL_YEARS.includes(schoolYear) || !schoolYear ? SCHOOL_YEARS : [schoolYear, ...SCHOOL_YEARS];
  const dirty =
    name.trim() !== profile.name || schoolYear !== profile.school_year || Number(goal) !== profile.daily_goal_minutes;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name, school_year: schoolYear, daily_goal_minutes: Number(goal) });
      await refreshProfile();
      toast.success("Perfil salvo!");
    } catch (err) {
      toast.error("Não foi possível salvar", errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleLoadSample() {
    setLoadingSample(true);
    try {
      const reward = await loadSampleData();
      celebrate(reward);
      toast.success("Dados de exemplo carregados!", "5 matérias, 20 sessões e 8 tarefas adicionadas.");
    } catch (err) {
      toast.error("Não foi possível carregar", errorMessage(err));
    } finally {
      setLoadingSample(false);
    }
  }

  return (
    <div>
      <PageHeader title="Perfil" subtitle="Seus dados e preferências de estudo." />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={handleSave} className="card space-y-5 self-start p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold">Informações pessoais</h2>
          <Field label="Nome">
            {(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />}
          </Field>
          <Field label="Série">
            {(id) => (
              <Select id={id} value={schoolYear} onChange={(e) => setSchoolYear(e.target.value)}>
                {years.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Meta diária (minutos)" hint={`= ${formatMinutes(Number(goal) || 0)} por dia · usada no anel "Hoje" do dashboard.`}>
            {(id) => (
              <Input id={id} type="number" min={10} max={720} step={5} value={goal} onChange={(e) => setGoal(e.target.value)} required />
            )}
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {[30, 60, 90, 120, 180].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setGoal(String(m))}
                className={
                  Number(goal) === m
                    ? "rounded-lg border border-neon-cyan/70 bg-neon-cyan/10 px-2.5 py-1 text-xs text-neon-cyan"
                    : "rounded-lg border border-line px-2.5 py-1 text-xs text-muted transition hover:border-neon-cyan/40 hover:text-ink"
                }
              >
                {formatMinutes(m)}
              </button>
            ))}
          </div>
          <div className="flex justify-end border-t border-line pt-4">
            <Button type="submit" loading={saving} disabled={!dirty}>
              <Save className="size-4" /> Salvar alterações
            </Button>
          </div>
        </form>

        <div className="space-y-4">
          <div className="card relative overflow-hidden p-5">
            <div className="absolute -top-16 -right-16 size-40 rounded-full bg-neon-violet/20 blur-3xl" />
            <div className="relative flex items-center gap-4">
              <div className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-neon-cyan/30 to-neon-pink/30 font-display text-2xl font-bold ring-1 ring-neon-violet/50">
                {profile.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-semibold">{profile.name}</p>
                <p className="truncate text-xs text-muted">{profile.school_year}</p>
              </div>
            </div>
            <div className="relative mt-5">
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="font-semibold text-neon-amber">Nível {lp.level}</span>
                <span className="text-muted">
                  {lp.current}/{lp.needed} XP
                </span>
              </div>
              <ProgressBar value={lp.current} max={lp.needed} />
            </div>
            <ul className="relative mt-5 space-y-2.5 text-sm">
              <li className="flex items-center gap-2 text-muted">
                <Zap className="size-4 text-neon-lime" /> <span className="text-ink">{profile.xp} XP</span> no total
              </li>
              <li className="flex items-center gap-2 text-muted">
                <Mail className="size-4 text-neon-cyan" /> <span className="truncate">{email}</span>
              </li>
              <li className="flex items-center gap-2 text-muted">
                <CalendarDays className="size-4 text-neon-pink" /> Desde{" "}
                {new Date(profile.created_at).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
              </li>
            </ul>
          </div>

          <div className="card space-y-2 p-5">
            <h2 className="mb-1 flex items-center gap-2 font-display font-semibold">
              <Database className="size-4 text-neon-violet" /> Dados
            </h2>
            <p className="text-xs text-muted">Por enquanto tudo fica salvo neste navegador (localStorage).</p>
            <Button variant="secondary" className="w-full" onClick={handleLoadSample} loading={loadingSample}>
              <Sparkles className="size-4 text-neon-amber" /> Carregar dados de exemplo
            </Button>
            <Button variant="secondary" className="w-full hover:border-neon-red/50" onClick={() => setConfirm("reset")}>
              <RotateCcw className="size-4 text-neon-red" /> Apagar meus dados de estudo
            </Button>
            <Button variant="ghost" className="w-full hover:text-neon-red" onClick={() => setConfirm("logout")}>
              <LogOut className="size-4" /> Sair da conta
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirm === "reset"}
        title="Apagar todos os dados de estudo?"
        message="Matérias, sessões, tarefas, conquistas e XP serão apagados. Sua conta e seu perfil continuam. Essa ação não pode ser desfeita."
        confirmLabel="Apagar tudo"
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          try {
            await resetMyData();
            await refreshProfile();
            celebrate({ xpDelta: 0, previousLevel: 1, level: 1, xp: 0, unlocked: [] });
            toast.success("Dados apagados", "Hora de recomeçar a jornada do zero!");
            setConfirm(null);
          } catch (err) {
            toast.error("Não foi possível apagar", errorMessage(err));
          }
        }}
      />
      <ConfirmDialog
        open={confirm === "logout"}
        title="Sair da conta?"
        message="Seus dados continuam salvos neste navegador. Você pode entrar de novo quando quiser."
        confirmLabel="Sair"
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          await logout();
          toast.info("Você saiu da conta. Até a próxima!");
          router.replace("/login");
        }}
      />
    </div>
  );
}
