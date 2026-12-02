import {
  AlertTriangle,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FocusSession, SmartReminder, Task, TaskStatusFilter, WeeklyGoal } from '../types/planner';
import { formatFullDateEs, formatRelativeDateEs, isTaskOverdue, toDateKey } from '../utils/dates';
import { FocusTimerCard } from './FocusTimerCard';

interface TodayViewProps {
  tasks: Task[];
  goals: WeeklyGoal[];
  focusSessions: FocusSession[];
  smartReminders: SmartReminder[];
  selectedProject: string;
  activeFocusTask: Task | null;
  onSelectFocusTask: (task: Task | null) => void;
  onToggleTask: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onPostponeTask: (taskId: string, days: number) => void;
  onSnoozeTaskOneHour: (taskId: string) => void;
  onNewTask: () => void;
  onOpenReminders: () => void;
  onCompleteFocusSession: (minutes: number, task: Task | null) => void;
}

const PRIORITY_LABEL: Record<Task['priority'], string> = {
  high: 'Alta',
  medium: 'Media',
  low: 'Baja',
};

const PRIORITY_TEXT_CLASS: Record<Task['priority'], string> = {
  high: 'text-rose-600 dark:text-rose-400 font-medium',
  medium: 'text-amber-600 dark:text-amber-400 font-medium',
  low: 'text-slate-500 dark:text-slate-400',
};

export function TodayView({
  tasks,
  goals,
  focusSessions,
  smartReminders,
  selectedProject,
  activeFocusTask,
  onSelectFocusTask,
  onToggleTask,
  onToggleSubtask,
  onEditTask,
  onDeleteTask,
  onPostponeTask,
  onSnoozeTaskOneHour,
  onNewTask,
  onOpenReminders,
  onCompleteFocusSession,
}: TodayViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatusFilter>('all');
  const [sortBy, setSortBy] = useState<'priority' | 'date' | 'duration'>('priority');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const todayKey = toDateKey(new Date());
  const now = new Date();

  const projectTasks = useMemo(
    () => (selectedProject === 'all' ? tasks : tasks.filter((t) => t.project === selectedProject)),
    [tasks, selectedProject]
  );

  const metrics = useMemo(() => {
    const todayPending = projectTasks.filter((t) => !t.completed && t.dueDate <= todayKey).length;
    const completedToday = projectTasks.filter(
      (t) => t.completed && t.completedAt && t.completedAt.slice(0, 10) === todayKey
    ).length;
    const overdue = projectTasks.filter((t) => isTaskOverdue(t.dueDate, t.dueTime, t.completed, now)).length;
    const focusTodayMinutes = focusSessions
      .filter((s) => s.completedAt.slice(0, 10) === todayKey)
      .reduce((acc, s) => acc + s.minutes, 0);
    return { todayPending, completedToday, overdue, focusTodayMinutes };
  }, [projectTasks, focusSessions, todayKey, now]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = projectTasks.filter((t) => {
      if (q && !t.title.toLowerCase().includes(q) && !t.project.toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter === 'pending') return !t.completed;
      if (statusFilter === 'completed') return t.completed;
      if (statusFilter === 'overdue') return isTaskOverdue(t.dueDate, t.dueTime, t.completed, now);
      return true;
    });

    const priorityRank = { high: 0, medium: 1, low: 2 };
    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (sortBy === 'priority') {
        const pDiff = priorityRank[a.priority] - priorityRank[b.priority];
        if (pDiff !== 0) return pDiff;
        return `${a.dueDate} ${a.dueTime || '23:59'}`.localeCompare(`${b.dueDate} ${b.dueTime || '23:59'}`);
      }
      if (sortBy === 'duration') {
        return a.estimatedMinutes - b.estimatedMinutes;
      }
      return `${a.dueDate} ${a.dueTime || '23:59'}`.localeCompare(`${b.dueDate} ${b.dueTime || '23:59'}`);
    });
  }, [projectTasks, search, statusFilter, sortBy, now]);

  const goalMap = useMemo(() => {
    const map = new Map<string, WeeklyGoal>();
    for (const g of goals) map.set(g.id, g);
    return map;
  }, [goals]);

  const topReminder = smartReminders[0] || null;

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 capitalize dark:text-slate-400">
            {formatFullDateEs(todayKey)}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {selectedProject === 'all' ? 'Agenda diaria y enfoque' : `Proyecto: ${selectedProject}`}
          </h1>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Pendientes hoy / atrasadas</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {metrics.todayPending}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Completadas hoy</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {metrics.completedToday}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Enfoque acumulado hoy</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
            {metrics.focusTodayMinutes} min
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Vencidas por atender</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              metrics.overdue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-50'
            }`}
          >
            {metrics.overdue}
          </p>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Left: Task List & Smart Reminder Callout */}
        <div className="space-y-4 xl:col-span-8">
          {topReminder && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{topReminder.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{topReminder.detail}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {topReminder.taskId && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const t = tasks.find((item) => item.id === topReminder.taskId);
                        if (t) onSelectFocusTask(t);
                      }}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap dark:bg-indigo-500 dark:hover:bg-indigo-600"
                    >
                      Iniciar enfoque
                    </button>
                    <button
                      type="button"
                      onClick={() => onSnoozeTaskOneHour(topReminder.taskId!)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Posponer 1h
                    </button>
                  </>
                )}
                {smartReminders.length > 1 && (
                  <button
                    type="button"
                    onClick={onOpenReminders}
                    className="text-xs font-medium text-slate-700 hover:underline whitespace-nowrap dark:text-slate-300"
                  >
                    Ver {smartReminders.length} alertas
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Search, Segmented Status Filter, Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar tarea o proyecto..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-950"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
                {(
                  [
                    { id: 'all', label: 'Todas' },
                    { id: 'pending', label: 'Pendientes' },
                    { id: 'overdue', label: 'Vencidas' },
                    { id: 'completed', label: 'Completadas' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      statusFilter === tab.id
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                aria-label="Ordenar tareas"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'priority' | 'date' | 'duration')}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="priority">Orden: Prioridad</option>
                <option value="date">Orden: Fecha y hora</option>
                <option value="duration">Orden: Más rápidas</option>
              </select>
            </div>
          </div>

          {/* Task Rows */}
          <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {filteredTasks.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  No hay tareas en esta vista
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Añade una nueva tarea o cambia los filtros activos para revisar tu planificación.
                </p>
                <button
                  type="button"
                  onClick={onNewTask}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Crear primera tarea</span>
                </button>
              </div>
            ) : (
              filteredTasks.map((task) => {
                const overdue = isTaskOverdue(task.dueDate, task.dueTime, task.completed, now);
                const linkedGoal = task.goalId ? goalMap.get(task.goalId) : undefined;
                const isFocused = activeFocusTask?.id === task.id;
                const hasDetails = task.subtasks.length > 0 || Boolean(task.notes);
                const isExpanded = Boolean(expandedIds[task.id]);

                return (
                  <div
                    key={task.id}
                    className={`px-4 py-3.5 transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                      isFocused ? 'bg-indigo-50/50 dark:bg-indigo-950/25' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          aria-label={task.completed ? `Marcar "${task.title}" como pendiente` : `Completar "${task.title}"`}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            task.completed
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white hover:border-indigo-500 dark:border-slate-600 dark:bg-slate-950 dark:hover:border-indigo-400'
                          }`}
                        >
                          {task.completed && <Check className="h-3.5 w-3.5" />}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p
                              className={`text-sm font-medium ${
                                task.completed
                                  ? 'text-slate-400 line-through dark:text-slate-500'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {task.title}
                            </p>
                            {hasDetails && (
                              <button
                                type="button"
                                onClick={() => toggleExpanded(task.id)}
                                aria-label="Mostrar detalles"
                                className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                              >
                                {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                              </button>
                            )}
                          </div>

                          {/* Zero-Pill Unboxed Metadata Line */}
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            <span>{task.project}</span>
                            <span aria-hidden="true">·</span>
                            <span className={`font-mono tabular-nums ${overdue ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}`}>
                              {formatRelativeDateEs(task.dueDate, todayKey)}
                              {task.dueTime ? ` ${task.dueTime}` : ''}
                              {overdue ? ' (Vencida)' : ''}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className={PRIORITY_TEXT_CLASS[task.priority]}>
                              Prioridad {PRIORITY_LABEL[task.priority]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{task.estimatedMinutes} min</span>
                            {task.subtasks.length > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length} pasos
                                </span>
                              </>
                            )}
                            {task.postponeCount > 0 && !task.completed && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-amber-600 dark:text-amber-400">
                                  Pospuesta {task.postponeCount}x
                                </span>
                              </>
                            )}
                            {linkedGoal && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate max-w-[200px] text-indigo-600 dark:text-indigo-400">
                                  Objetivo: {linkedGoal.title}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Row Actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        {!task.completed && (
                          <>
                            <button
                              type="button"
                              onClick={() => onSelectFocusTask(task)}
                              title="Iniciar bloque de enfoque"
                              className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50 whitespace-nowrap dark:text-indigo-400 dark:hover:bg-indigo-950/60"
                            >
                              <Play className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Enfocar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onPostponeTask(task.id, 1)}
                              title="Mover para mañana"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <CalendarClock className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          aria-label="Editar tarea"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label="Eliminar tarea"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Expanded Subtasks & Notes */}
                    {isExpanded && hasDetails && (
                      <div className="mt-3 ml-8 space-y-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                        {task.notes && <p className="text-xs text-slate-600 dark:text-slate-400">{task.notes}</p>}
                        {task.subtasks.length > 0 && (
                          <ul className="space-y-1.5">
                            {task.subtasks.map((sub) => (
                              <li key={sub.id}>
                                <button
                                  type="button"
                                  onClick={() => onToggleSubtask(task.id, sub.id)}
                                  className="flex items-center gap-2 text-left text-xs text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                                >
                                  <span
                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                      sub.done
                                        ? 'border-emerald-600 bg-emerald-600 text-white'
                                        : 'border-slate-300 dark:border-slate-600'
                                    }`}
                                  >
                                    {sub.done && <Check className="h-2.5 w-2.5" />}
                                  </span>
                                  <span className={sub.done ? 'line-through text-slate-400 dark:text-slate-500' : ''}>
                                    {sub.title}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Integrated Focus Timer & Quick Anti-Procrastination Summary */}
        <div className="space-y-4 xl:col-span-4">
          <FocusTimerCard
            activeTask={activeFocusTask}
            onClearTask={() => onSelectFocusTask(null)}
            onCompleteSession={onCompleteFocusSession}
            onCompleteTask={onToggleTask}
          />

          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Regla de desbloqueo rápido
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Si una tarea supera 2 posposiciones, selecciona un sprint de 15 minutos o divídela en pasos de menos de 10 minutos para eliminar la fricción inicial.
            </p>
            <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <div className="flex items-center justify-between">
                <span>Sesiones registradas hoy</span>
                <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                  {focusSessions.filter((s) => s.completedAt.slice(0, 10) === todayKey).length}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
