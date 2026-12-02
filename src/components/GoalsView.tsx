import { Check, ChevronLeft, ChevronRight, Edit3, Plus, Target, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Task, WeeklyGoal } from '../types/planner';
import { addDays, formatWeekRangeEs, getMondayOfWeek } from '../utils/dates';

interface GoalsViewProps {
  goals: WeeklyGoal[];
  tasks: Task[];
  selectedProject: string;
  weeklyCapacityHours: number;
  onNewGoal: (weekStart: string) => void;
  onEditGoal: (goal: WeeklyGoal) => void;
  onDeleteGoal: (goalId: string) => void;
  onToggleMilestone: (goalId: string, milestoneId: string) => void;
  onNewTaskForGoal: (goalId: string) => void;
  onToggleTask: (taskId: string) => void;
}

export function GoalsView({
  goals,
  tasks,
  selectedProject,
  weeklyCapacityHours,
  onNewGoal,
  onEditGoal,
  onDeleteGoal,
  onToggleMilestone,
  onNewTaskForGoal,
  onToggleTask,
}: GoalsViewProps) {
  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek());
  const weekEnd = addDays(weekStart, 6);
  const currentMonday = getMondayOfWeek();

  const weekGoals = useMemo(() => {
    return goals.filter((g) => {
      if (g.weekStart !== weekStart) return false;
      if (selectedProject !== 'all' && g.project !== selectedProject) return false;
      return true;
    });
  }, [goals, weekStart, selectedProject]);

  const weekTasks = useMemo(() => {
    return tasks.filter((t) => t.dueDate >= weekStart && t.dueDate <= weekEnd);
  }, [tasks, weekStart, weekEnd]);

  const plannedHours = useMemo(() => {
    const goalHours = weekGoals.reduce((sum, g) => sum + g.targetHours, 0);
    const taskHours = Math.round((weekTasks.reduce((sum, t) => sum + t.estimatedMinutes, 0) / 60) * 10) / 10;
    return { goalHours, taskHours };
  }, [weekGoals, weekTasks]);

  const capacityRatio = Math.min(100, Math.round((plannedHours.goalHours / Math.max(1, weeklyCapacityHours)) * 100));

  return (
    <div className="space-y-6">
      {/* Header & Week Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {weekStart === currentMonday
              ? 'Semana actual'
              : weekStart > currentMonday
                ? 'Planificación futura'
                : 'Historial semanal'}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Objetivos semanales
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setWeekStart((w) => addDays(w, -7))}
              aria-label="Semana anterior"
              className="inline-flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setWeekStart(currentMonday)}
              className="px-3 py-1.5 font-mono text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {formatWeekRangeEs(weekStart)}
            </button>
            <button
              type="button"
              onClick={() => setWeekStart((w) => addDays(w, 7))}
              aria-label="Próxima semana"
              className="inline-flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNewGoal(weekStart)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            <Plus className="h-4 w-4" />
            <span>Nuevo objetivo</span>
          </button>
        </div>
      </div>

      {/* Weekly Capacity Summary */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Carga semanal planificada
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Metas asignadas: <span className="font-mono font-semibold tabular-nums">{plannedHours.goalHours} h</span> ·
              Tareas agendadas en calendario: <span className="font-mono font-semibold tabular-nums">{plannedHours.taskHours} h</span> ·
              Capacidad recomendada: <span className="font-mono font-semibold tabular-nums">{weeklyCapacityHours} h</span>
            </p>
          </div>
          <span
            className={`font-mono text-sm font-semibold tabular-nums ${
              plannedHours.goalHours > weeklyCapacityHours
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {capacityRatio}% de capacidad
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full transition-all duration-300 ${
              plannedHours.goalHours > weeklyCapacityHours ? 'bg-amber-500' : 'bg-indigo-600 dark:bg-indigo-500'
            }`}
            style={{ width: `${capacityRatio}%` }}
          />
        </div>
      </div>

      {/* Goals Grid */}
      {weekGoals.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <Target className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            No hay objetivos definidos para esta semana
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Define de 2 a 4 objetivos clave para alinear tus tareas diarias y evitar dispersión.
          </p>
          <button
            type="button"
            onClick={() => onNewGoal(weekStart)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Crear objetivo semanal</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {weekGoals.map((goal) => {
            const linkedTasks = tasks.filter((t) => t.goalId === goal.id);
            const totalUnits = goal.milestones.length + linkedTasks.length;
            const doneUnits =
              goal.milestones.filter((m) => m.done).length + linkedTasks.filter((t) => t.completed).length;
            const progressPct = totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0;

            return (
              <article
                key={goal.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {goal.project} · <span className="font-mono tabular-nums">{goal.targetHours} h meta</span>
                      </p>
                      <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                        {goal.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditGoal(goal)}
                        aria-label="Editar objetivo"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteGoal(goal.id)}
                        aria-label="Eliminar objetivo"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {goal.description && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {goal.description}
                    </p>
                  )}

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        Avance ({doneUnits}/{totalUnits} entregables)
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {progressPct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full transition-all duration-300 ${
                          progressPct === 100 ? 'bg-emerald-600' : 'bg-indigo-600 dark:bg-indigo-500'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Milestones */}
                  {goal.milestones.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Hitos clave</p>
                      <ul className="mt-2 space-y-1.5">
                        {goal.milestones.map((ms) => (
                          <li key={ms.id}>
                            <button
                              type="button"
                              onClick={() => onToggleMilestone(goal.id, ms.id)}
                              className="flex w-full items-center gap-2.5 text-left text-xs text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  ms.done
                                    ? 'border-emerald-600 bg-emerald-600 text-white'
                                    : 'border-slate-300 dark:border-slate-600'
                                }`}
                              >
                                {ms.done && <Check className="h-2.5 w-2.5" />}
                              </span>
                              <span className={ms.done ? 'line-through text-slate-400 dark:text-slate-500' : ''}>
                                {ms.title}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Linked Daily Tasks */}
                  {linkedTasks.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tareas vinculadas</p>
                      <ul className="mt-2 space-y-1.5">
                        {linkedTasks.map((t) => (
                          <li key={t.id}>
                            <button
                              type="button"
                              onClick={() => onToggleTask(t.id)}
                              className="flex w-full items-center justify-between gap-2 text-left text-xs text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                    t.completed
                                      ? 'border-emerald-600 bg-emerald-600 text-white'
                                      : 'border-slate-300 dark:border-slate-600'
                                  }`}
                                >
                                  {t.completed && <Check className="h-2.5 w-2.5" />}
                                </span>
                                <span className={`truncate ${t.completed ? 'line-through text-slate-400 dark:text-slate-500' : ''}`}>
                                  {t.title}
                                </span>
                              </span>
                              <span className="font-mono text-[11px] tabular-nums text-slate-400 shrink-0">
                                {t.dueDate.slice(5)}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onNewTaskForGoal(goal.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Añadir tarea diaria a este objetivo</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
