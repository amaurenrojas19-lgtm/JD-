import { CalendarClock, Check, ChevronLeft, ChevronRight, Edit3, Play, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Task } from '../types/planner';
import {
  addDays,
  formatFullDateEs,
  formatMonthTitleEs,
  formatWeekRangeEs,
  getMondayOfWeek,
  getMonthGridDays,
  getWeekDays,
  isTaskOverdue,
  parseDateKey,
  toDateKey,
} from '../utils/dates';

interface CalendarViewProps {
  tasks: Task[];
  selectedProject: string;
  onToggleTask: (taskId: string) => void;
  onEditTask: (task: Task) => void;
  onNewTaskOnDate: (dateKey: string) => void;
  onRescheduleTask: (taskId: string, newDateKey: string) => void;
  onFocusTask: (task: Task) => void;
}

const WEEKDAY_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export function CalendarView({
  tasks,
  selectedProject,
  onToggleTask,
  onEditTask,
  onNewTaskOnDate,
  onRescheduleTask,
  onFocusTask,
}: CalendarViewProps) {
  const todayKey = toDateKey(new Date());
  const [mode, setMode] = useState<'month' | 'week'>('month');
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [cursorYear, setCursorYear] = useState(() => new Date().getFullYear());
  const [cursorMonth, setCursorMonth] = useState(() => new Date().getMonth());
  const [cursorWeekStart, setCursorWeekStart] = useState(() => getMondayOfWeek());

  const projectTasks = useMemo(
    () => (selectedProject === 'all' ? tasks : tasks.filter((t) => t.project === selectedProject)),
    [tasks, selectedProject]
  );

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of projectTasks) {
      const existing = map.get(task.dueDate) || [];
      existing.push(task);
      map.set(task.dueDate, existing);
    }
    for (const [k, list] of map.entries()) {
      list.sort((a, b) => (a.dueTime || '23:59').localeCompare(b.dueTime || '23:59'));
      map.set(k, list);
    }
    return map;
  }, [projectTasks]);

  const monthCells = useMemo(() => getMonthGridDays(cursorYear, cursorMonth), [cursorYear, cursorMonth]);
  const weekDays = useMemo(() => getWeekDays(cursorWeekStart), [cursorWeekStart]);

  const goPrev = () => {
    if (mode === 'month') {
      const d = new Date(cursorYear, cursorMonth - 1, 1);
      setCursorYear(d.getFullYear());
      setCursorMonth(d.getMonth());
    } else {
      setCursorWeekStart((w) => addDays(w, -7));
    }
  };

  const goNext = () => {
    if (mode === 'month') {
      const d = new Date(cursorYear, cursorMonth + 1, 1);
      setCursorYear(d.getFullYear());
      setCursorMonth(d.getMonth());
    } else {
      setCursorWeekStart((w) => addDays(w, 7));
    }
  };

  const goToday = () => {
    const now = new Date();
    setCursorYear(now.getFullYear());
    setCursorMonth(now.getMonth());
    setCursorWeekStart(getMondayOfWeek(now));
    setSelectedDate(todayKey);
  };

  const selectedDayTasks = tasksByDate.get(selectedDate) || [];
  const now = new Date();

  return (
    <div className="space-y-6">
      {/* Header & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Planificación visual de entregas y bloques diarios
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Calendario
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setMode('month')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'month'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Vista mensual
            </button>
            <button
              type="button"
              onClick={() => {
                setCursorWeekStart(getMondayOfWeek(selectedDate));
                setMode('week');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'week'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Vista semanal
            </button>
          </div>

          <div className="flex items-center rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Periodo anterior"
              className="inline-flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {mode === 'month' ? formatMonthTitleEs(cursorYear, cursorMonth) : formatWeekRangeEs(cursorWeekStart)}
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Siguiente periodo"
              className="inline-flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid + Day Detail Panel */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white xl:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          {mode === 'month' ? (
            <>
              <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                {WEEKDAY_HEADERS.map((day) => (
                  <div
                    key={day}
                    className="py-2.5 text-center text-xs font-medium text-slate-500 dark:text-slate-400"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 dark:divide-slate-800">
                {monthCells.map((cell) => {
                  const dayTasks = tasksByDate.get(cell.dateKey) || [];
                  const dayNum = parseDateKey(cell.dateKey).getDate();
                  const isToday = cell.dateKey === todayKey;
                  const isSelected = cell.dateKey === selectedDate;

                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => setSelectedDate(cell.dateKey)}
                      className={`flex min-h-[96px] flex-col items-stretch p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                        isSelected
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/35'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      } ${!cell.inCurrentMonth ? 'opacity-45' : ''}`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-xs tabular-nums ${
                            isToday
                              ? 'bg-indigo-600 font-semibold text-white dark:bg-indigo-500'
                              : 'font-medium text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {dayNum}
                        </span>
                        {dayTasks.length > 0 && (
                          <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                            {dayTasks.length}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 space-y-1 overflow-hidden">
                        {dayTasks.slice(0, 3).map((t) => {
                          const overdue = isTaskOverdue(t.dueDate, t.dueTime, t.completed, now);
                          return (
                            <p
                              key={t.id}
                              className={`truncate text-[11px] leading-tight ${
                                t.completed
                                  ? 'text-slate-400 line-through dark:text-slate-500'
                                  : overdue
                                    ? 'font-medium text-rose-600 dark:text-rose-400'
                                    : t.priority === 'high'
                                      ? 'font-medium text-slate-900 dark:text-slate-100'
                                      : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {t.dueTime ? `${t.dueTime} ` : ''}
                              {t.title}
                            </p>
                          );
                        })}
                        {dayTasks.length > 3 && (
                          <p className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400">
                            +{dayTasks.length - 3} más
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-7 sm:divide-x sm:divide-y-0 dark:divide-slate-800">
              {weekDays.map((dateKey, idx) => {
                const dayTasks = tasksByDate.get(dateKey) || [];
                const dayNum = parseDateKey(dateKey).getDate();
                const isToday = dateKey === todayKey;
                const isSelected = dateKey === selectedDate;

                return (
                  <div
                    key={dateKey}
                    onClick={() => setSelectedDate(dateKey)}
                    className={`flex min-h-[340px] cursor-pointer flex-col p-3 transition-colors ${
                      isSelected ? 'bg-indigo-50/50 dark:bg-indigo-950/25' : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {WEEKDAY_HEADERS[idx]}
                      </span>
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-xs tabular-nums ${
                          isToday
                            ? 'bg-indigo-600 font-semibold text-white dark:bg-indigo-500'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {dayNum}
                      </span>
                    </div>

                    <div className="mt-2.5 flex-1 space-y-2">
                      {dayTasks.map((t) => (
                        <div
                          key={t.id}
                          className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <p
                            className={`text-xs font-medium leading-snug ${
                              t.completed ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {t.title}
                          </p>
                          <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                            {t.dueTime || 'Todo el día'} · {t.estimatedMinutes}m
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Selected Day Agenda Panel */}
        <aside className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">{selectedDate}</p>
              <h2 className="mt-0.5 font-display text-base font-semibold capitalize text-slate-900 dark:text-slate-50">
                {formatFullDateEs(selectedDate)}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNewTaskOnDate(selectedDate)}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Añadir</span>
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {selectedDayTasks.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Día libre de entregas</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Aprovecha para programar un bloque de enfoque o adelantar tareas del objetivo semanal.
                </p>
              </div>
            ) : (
              selectedDayTasks.map((task) => (
                <div
                  key={task.id}
                  className="rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          task.completed
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {task.completed && <Check className="h-2.5 w-2.5" />}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          task.completed ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditTask(task)}
                      aria-label="Editar tarea"
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pl-6 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      {task.dueTime || 'Sin hora'} · {task.project} · {task.estimatedMinutes}m
                    </span>

                    {!task.completed && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onFocusTask(task)}
                          className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          <Play className="h-3 w-3" />
                          <span>Enfocar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRescheduleTask(task.id, addDays(task.dueDate, 1))}
                          className="inline-flex items-center gap-1 font-medium text-slate-600 hover:underline dark:text-slate-300"
                        >
                          <CalendarClock className="h-3 w-3" />
                          <span>+1 día</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
