import { CheckCircle2, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Task } from '../types/planner';

interface FocusTimerCardProps {
  activeTask: Task | null;
  onClearTask: () => void;
  onCompleteSession: (minutes: number, task: Task | null) => void;
  onCompleteTask?: (taskId: string) => void;
}

const PRESETS = [
  { label: 'Sprint 15m', minutes: 15 },
  { label: 'Pomodoro 25m', minutes: 25 },
  { label: 'Profundo 50m', minutes: 50 },
];

export function FocusTimerCard({
  activeTask,
  onClearTask,
  onCompleteSession,
  onCompleteTask,
}: FocusTimerCardProps) {
  const [selectedMinutes, setSelectedMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [lastLoggedMsg, setLastLoggedMsg] = useState<string | null>(null);
  const intervalRef = useRef<number | null>(null);

  const selectPreset = (mins: number) => {
    setRunning(false);
    setSelectedMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onCompleteSession(selectedMinutes, activeTask);
          setLastLoggedMsg(`+${selectedMinutes} min registrados`);
          window.setTimeout(() => setLastLoggedMsg(null), 4000);
          return selectedMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [running, selectedMinutes, activeTask, onCompleteSession]);

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');
  const totalSeconds = selectedMinutes * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const progressPct = totalSeconds > 0 ? Math.round((elapsedSeconds / totalSeconds) * 100) : 0;

  const handleFinishEarly = () => {
    const elapsedMins = Math.max(1, Math.round(elapsedSeconds / 60));
    setRunning(false);
    onCompleteSession(elapsedMins, activeTask);
    setSecondsLeft(selectedMinutes * 60);
    setLastLoggedMsg(`+${elapsedMins} min guardados`);
    window.setTimeout(() => setLastLoggedMsg(null), 4000);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Bloque de enfoque
          </h2>
        </div>
        <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
          {progressPct}%
        </span>
      </div>

      {/* Preset Selector */}
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
        {PRESETS.map((preset) => {
          const active = selectedMinutes === preset.minutes;
          return (
            <button
              key={preset.minutes}
              type="button"
              onClick={() => selectPreset(preset.minutes)}
              className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Countdown */}
      <div className="mt-5 text-center">
        <p className="font-mono text-4xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
          {minsDisplay}:{secsDisplay}
        </p>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Active Task Binding */}
      <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
        {activeTask ? (
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">Trabajando en</p>
              <p className="mt-0.5 truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                {activeTask.title}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeTask.project} · {activeTask.estimatedMinutes} min estimados
              </p>
            </div>
            <button
              type="button"
              onClick={onClearTask}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 whitespace-nowrap dark:text-slate-400 dark:hover:text-slate-200"
            >
              Cambiar
            </button>
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Selecciona “Enfocar” en cualquier tarea o inicia un bloque libre para combatir la procrastinación.
          </p>
        )}
      </div>

      {/* Controls */}
      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap dark:bg-indigo-500 dark:hover:bg-indigo-600"
        >
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          <span>{running ? 'Pausar' : elapsedSeconds > 0 ? 'Reanudar' : 'Iniciar enfoque'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setSecondsLeft(selectedMinutes * 60);
          }}
          aria-label="Reiniciar temporizador"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {elapsedSeconds >= 60 && (
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleFinishEarly}
            className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Registrar tiempo avanzado ({Math.max(1, Math.round(elapsedSeconds / 60))} min)
          </button>
          {activeTask && !activeTask.completed && onCompleteTask && (
            <button
              type="button"
              onClick={() => {
                handleFinishEarly();
                onCompleteTask(activeTask.id);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Terminar tarea</span>
            </button>
          )}
        </div>
      )}

      {lastLoggedMsg && (
        <p className="mt-3 text-center font-mono text-xs font-medium text-emerald-600 dark:text-emerald-400">
          {lastLoggedMsg}
        </p>
      )}
    </section>
  );
}
