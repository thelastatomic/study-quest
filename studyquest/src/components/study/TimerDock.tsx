"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Play, Square, Trash2 } from "lucide-react";
import type { SessionInput, Subject } from "@/lib/types";
import { createSession, getSubjects } from "@/lib/data";
import { useTimer, formatElapsed } from "@/components/providers/TimerProvider";
import { useGame } from "@/components/providers/GameProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SessionFormModal } from "./forms";
import { errorMessage } from "@/lib/utils";
import { today } from "@/lib/dates";
import { xpForSession } from "@/lib/gamification";

/**
 * Cronômetro "Iniciar estudo": modal para escolher a matéria, widget flutuante
 * enquanto conta e modal para salvar a sessão ao parar.
 */
export function TimerDock() {
  const timer = useTimer();
  const { celebrate } = useGame();
  const toast = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chooserOpen, setChooserOpen] = useState(false);
  const [chosen, setChosen] = useState("");
  const [saveInitial, setSaveInitial] = useState<Partial<SessionInput> | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const lastRequest = useRef(timer.startRequested);

  async function loadSubjects() {
    try {
      const list = await getSubjects();
      setSubjects(list);
      return list;
    } catch (e) {
      toast.error("Erro ao carregar matérias", errorMessage(e));
      return [];
    }
  }

  // Abre o seletor quando alguma tela chama requestStart()
  useEffect(() => {
    if (timer.startRequested === lastRequest.current) return;
    lastRequest.current = timer.startRequested;
    if (timer.running) return;
    loadSubjects().then((list) => {
      setChosen((c) => (list.some((s) => s.id === c) ? c : (list[0]?.id ?? "")));
      setChooserOpen(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer.startRequested]);

  // Mantém a lista de matérias para mostrar o nome no widget
  useEffect(() => {
    if (timer.running && !subjects.some((s) => s.id === timer.running?.subjectId)) loadSubjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer.running]);

  const runningSubject = subjects.find((s) => s.id === timer.running?.subjectId);
  const color = runningSubject?.color ?? "#22d3ee";

  function handleStart() {
    if (!chosen) return;
    timer.start(chosen);
    setChooserOpen(false);
    const name = subjects.find((s) => s.id === chosen)?.name;
    toast.info("Cronômetro iniciado", `Bons estudos${name ? ` de ${name}` : ""}! Pare quando terminar para registrar.`);
  }

  async function handleStop() {
    const result = timer.stop();
    if (!result) return;
    if (subjects.length === 0) await loadSubjects();
    if (result.minutes < 1) {
      toast.info("Sessão muito curta", "Estude pelo menos 1 minuto para registrar a sessão.");
      return;
    }
    setSaveInitial({ subject_id: result.subjectId, duration_minutes: result.minutes, date: today(), notes: "" });
  }

  async function handleSave(input: SessionInput) {
    const { reward } = await createSession(input);
    setSaveInitial(null);
    celebrate(reward);
    toast.success("Sessão registrada!", `+${reward.xpDelta} XP e ${Math.floor(input.duration_minutes / 2)} min de game liberados.`);
  }

  const elapsedMin = Math.floor(timer.elapsedSeconds / 60);

  return (
    <>
      {timer.running && (
        <div className="fixed inset-x-3 bottom-[76px] z-50 animate-slide-up md:inset-x-auto md:right-6 md:bottom-6 md:w-80">
          <div
            className="card flex items-center gap-3 border-2 p-3 shadow-2xl"
            style={{ borderColor: `${color}99`, boxShadow: `0 0 40px -12px ${color}` }}
          >
            <span className="relative flex size-3 shrink-0">
              <span className="absolute inline-flex size-full animate-ping rounded-full opacity-75" style={{ background: color }} />
              <span className="relative inline-flex size-3 rounded-full" style={{ background: color }} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-muted">Estudando {runningSubject?.name ?? "…"}</p>
              <p className="font-display text-2xl leading-tight font-bold tabular-nums">{formatElapsed(timer.elapsedSeconds)}</p>
              <p className="text-[11px] text-neon-lime">+{xpForSession(elapsedMin)} XP até agora</p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setConfirmDiscard(true)} aria-label="Descartar cronômetro">
              <Trash2 className="size-4" />
            </Button>
            <Button variant="danger" size="sm" onClick={handleStop} aria-label="Parar e registrar sessão">
              <Square className="size-3.5" fill="currentColor" /> Parar
            </Button>
          </div>
        </div>
      )}

      <Modal
        open={chooserOpen}
        onClose={() => setChooserOpen(false)}
        title="Iniciar estudo"
        description="Escolha a matéria. O cronômetro continua mesmo se você trocar de tela."
        size="sm"
        footer={
          subjects.length > 0 ? (
            <>
              <Button variant="ghost" onClick={() => setChooserOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleStart} disabled={!chosen}>
                <Play className="size-4" fill="currentColor" /> Começar
              </Button>
            </>
          ) : undefined
        }
      >
        {subjects.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <BookOpen className="size-10 text-neon-cyan" />
            <p className="text-sm text-muted">Você ainda não tem matérias. Crie uma para começar a estudar.</p>
            <Link
              href="/materias"
              onClick={() => setChooserOpen(false)}
              className="rounded-lg bg-gradient-to-r from-neon-cyan via-neon-violet to-neon-pink px-3 py-1.5 text-xs font-semibold text-bg"
            >
              Criar matéria
            </Link>
          </div>
        ) : (
          <div className="grid gap-2" role="radiogroup" aria-label="Matéria">
            {subjects.map((s) => (
              <button
                key={s.id}
                role="radio"
                aria-checked={chosen === s.id}
                onClick={() => setChosen(s.id)}
                onDoubleClick={() => {
                  setChosen(s.id);
                  timer.start(s.id);
                  setChooserOpen(false);
                }}
                className="flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition"
                style={{
                  borderColor: chosen === s.id ? s.color : "var(--color-line)",
                  background: chosen === s.id ? `${s.color}14` : undefined,
                  boxShadow: chosen === s.id ? `0 0 18px -8px ${s.color}` : undefined,
                }}
              >
                <span className="size-3 rounded-full" style={{ background: s.color, boxShadow: `0 0 8px ${s.color}` }} />
                <span className="flex-1 font-medium">{s.name}</span>
                {chosen === s.id && <span className="text-xs font-semibold" style={{ color: s.color }}>Selecionada</span>}
              </button>
            ))}
          </div>
        )}
      </Modal>

      <SessionFormModal
        open={saveInitial !== null}
        session={null}
        subjects={subjects}
        initial={saveInitial ?? undefined}
        title="Salvar sessão do cronômetro"
        onClose={() => {
          setSaveInitial(null);
          toast.info("Sessão descartada");
        }}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        open={confirmDiscard}
        title="Descartar cronômetro?"
        message="O tempo contado até agora será perdido e nenhuma sessão será registrada."
        confirmLabel="Descartar"
        onClose={() => setConfirmDiscard(false)}
        onConfirm={() => {
          timer.cancel();
          setConfirmDiscard(false);
          toast.info("Cronômetro descartado");
        }}
      />
    </>
  );
}
