import { useMemo, useState } from 'react';
import type { FocusSession, Task, WeeklyGoal } from '../types/planner';
import { addDays, parseDateKey, toDateKey } from '../utils/dates';

interface AnalyticsViewProps {
  tasks: Task[];
  goals: WeeklyGoal[];
  focusSessions: FocusSession[];
  projects: string[];
}

export function AnalyticsView({ tasks, goals, focusSessions, projects }: AnalyticsViewProps) {
  const todayKey = toDateKey(new Date());
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const stats = useMemo(() => {
    const windowStart = addDays(todayKey, -13);
    const completedAll = tasks.filter((t) => t.completed);
    const completionRate = tasks.length > 0 ? Math.round((completedAll.length / tasks.length) * 100) : 0;

    // 14-day focus hours
    const focus14Minutes = focusSessions
      .filter((s) => s.completedAt.slice(0, 10) >= windowStart)
      .reduce((acc, s) => acc + s.minutes, 0);
    const focus14Hours = Math.round((focus14Minutes / 60) * 10) / 10;

    // Streak calculation (consecutive days ending today or yesterday with >=1 completed task or focus session)
    const activeDates = new Set<string>();
    for (const t of completedAll) {
      if (t.completedAt) activeDates.add(t.completedAt.slice(0, 10));
    }
    for (const s of focusSessions) {
      activeDates.add(s.completedAt.slice(0, 10));
    }
    let streak = 0;
    let cursor = activeDates.has(todayKey) ? todayKey : addDays(todayKey, -1);
    while (activeDates.has(cursor)) {
      streak++;
      cursor = addDays(cursor, -1);
    }

    // Rescued from procrastination (postponeCount > 0 and completed)
    const rescuedCount = completedAll.filter((t) => t.postponeCount > 0).length;
    const totalPostponed = tasks.filter((t) => t.postponeCount > 0).length;
    const rescueRate = totalPostponed > 0 ? Math.round((rescuedCount / totalPostponed) * 100) : 100;

    // 14-day daily chart data
    const days = Array.from({ length: 14 }, (_, i) => {
      const dateKey = addDays(windowStart, i);
      const completedCount = completedAll.filter((t) => t.completedAt?.slice(0, 10) === dateKey).length;
      const focusMins = focusSessions
        .filter((s) => s.completedAt.slice(0, 10) === dateKey)
        .reduce((sum, s) => sum + s.minutes, 0);
      const d = parseDateKey(dateKey);
      const shortLabel = d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
      return { dateKey, shortLabel, completedCount, focusMins };
    });

    // Project breakdown
    const allProjectNames = Array.from(new Set([...projects, ...tasks.map((t) => t.project)]));
    const projectRows = allProjectNames.map((name) => {
      const pTasks = tasks.filter((t) => t.project === name);
      const done = pTasks.filter((t) => t.completed).length;
      const pending = pTasks.length - done;
      const focusMins = focusSessions
        .filter((s) => s.project === name)
        .reduce((sum, s) => sum + s.minutes, 0);
      const rate = pTasks.length > 0 ? Math.round((done / pTasks.length) * 100) : 0;
      return { name, total: pTasks.length, done, pending, focusMins, rate };
    });

    // Peak productivity time of day
    const slots = { morning: 0, afternoon: 0, evening: 0 };
    for (const t of completedAll) {
      if (!t.completedAt) continue;
      const h = new Date(t.completedAt).getHours();
      if (h >= 5 && h < 12) slots.morning++;
      else if (h >= 12 && h < 18) slots.afternoon++;
      else slots.evening++;
    }
    const slotTotal = Math.max(1, slots.morning + slots.afternoon + slots.evening);

    // Goal completion summary
    const goalsWithProgress = goals.map((g) => {
      const linked = tasks.filter((t) => t.goalId === g.id);
      const total = g.milestones.length + linked.length;
      const done = g.milestones.filter((m) => m.done).length + linked.filter((t) => t.completed).length;
      return total > 0 ? done / total : 0;
    });
    const avgGoalCompletion =
      goalsWithProgress.length > 0
        ? Math.round((goalsWithProgress.reduce((a, b) => a + b, 0) / goalsWithProgress.length) * 100)
        : 0;

    return {
      completionRate,
      completedTotal: completedAll.length,
      tasksTotal: tasks.length,
      focus14Hours,
      focus14Minutes,
      streak,
      rescuedCount,
      rescueRate,
      days,
      projectRows,
      slots,
      slotTotal,
      avgGoalCompletion,
    };
  }, [tasks, goals, focusSessions, projects, todayKey]);

  const maxTasksDay = Math.max(1, ...stats.days.map((d) => d.completedCount));
  const maxFocusDay = Math.max(30, ...stats.days.map((d) => d.focusMins));
  const inspected = stats.days.find((d) => d.dateKey === hoveredDay) || stats.days[stats.days.length - 1];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Rendimiento real, consistencia diaria e índice anti-procrastinación
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Estadísticas y seguimiento
        </h1>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Tasa de cumplimiento global</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {stats.completionRate}%
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {stats.completedTotal} de {stats.tasksTotal} tareas
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Racha de actividad</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {stats.streak} {stats.streak === 1 ? 'día' : 'días'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Días consecutivos ejecutando</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Enfoque profundo (14 días)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
            {stats.focus14Hours} h
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {stats.focus14Minutes} min acumulados
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Rescate de posposición</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {stats.rescueRate}%
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {stats.rescuedCount} tareas desbloqueadas
          </p>
        </div>
      </div>

      {/* 14-Day Activity Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Actividad de los últimos 14 días
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pasa el cursor sobre cualquier día para inspeccionar tareas completadas y minutos de enfoque.
            </p>
          </div>
          {inspected && (
            <div className="text-right font-mono text-xs tabular-nums">
              <p className="font-semibold text-slate-900 dark:text-slate-100">{inspected.shortLabel}</p>
              <p className="text-slate-500 dark:text-slate-400">
                {inspected.completedCount} tareas · {inspected.focusMins} min enfoque
              </p>
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-14 items-end gap-2 h-44 pt-4">
          {stats.days.map((day) => {
            const taskH = Math.round((day.completedCount / maxTasksDay) * 100);
            const focusH = Math.round((day.focusMins / maxFocusDay) * 100);
            const active = inspected?.dateKey === day.dateKey;

            return (
              <div
                key={day.dateKey}
                onMouseEnter={() => setHoveredDay(day.dateKey)}
                className={`group flex h-full flex-col items-center justify-end gap-1.5 rounded-lg p-1 transition-colors ${
                  active ? 'bg-slate-50 dark:bg-slate-800/60' : ''
                }`}
              >
                <div className="flex w-full flex-1 items-end justify-center gap-1">
                  <div
                    title={`${day.completedCount} tareas completadas`}
                    className="w-2.5 rounded-t bg-indigo-600 transition-all duration-200 dark:bg-indigo-500"
                    style={{ height: `${Math.max(4, taskH)}%` }}
                  />
                  <div
                    title={`${day.focusMins} min enfoque`}
                    className="w-2.5 rounded-t bg-emerald-500/80 transition-all duration-200 dark:bg-emerald-400/80"
                    style={{ height: `${Math.max(4, focusH)}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
                  {day.dateKey.slice(8)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-5 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <span className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-indigo-600 dark:bg-indigo-500" />
            Tareas completadas
          </span>
          <span className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-500 dark:bg-emerald-400" />
            Minutos de enfoque
          </span>
        </div>
      </section>

      {/* Bottom 2-Column Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Project Table */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Desglose por proyecto
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Proyecto</th>
                  <th className="px-4 py-2.5 text-right font-medium">Pendientes</th>
                  <th className="px-4 py-2.5 text-right font-medium">Completadas</th>
                  <th className="px-4 py-2.5 text-right font-medium">Enfoque</th>
                  <th className="px-5 py-2.5 text-right font-medium">Avance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {stats.projectRows.map((row) => (
                  <tr key={row.name} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">{row.name}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {row.pending}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                      {row.done}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {row.focusMins}m
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {row.rate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Peak Time-of-Day & Goals Summary */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Franja de mayor productividad
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Distribución según las horas reales en las que cierras tus tareas.
          </p>

          <div className="mt-5 space-y-4">
            {[
              { label: 'Mañana (05:00 – 12:00)', count: stats.slots.morning },
              { label: 'Tarde (12:00 – 18:00)', count: stats.slots.afternoon },
              { label: 'Noche (18:00 – 05:00)', count: stats.slots.evening },
            ].map((slot) => {
              const pct = Math.round((slot.count / stats.slotTotal) * 100);
              return (
                <div key={slot.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{slot.label}</span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {slot.count} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full bg-indigo-600 dark:bg-indigo-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Avance promedio de objetivos semanales</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {stats.avgGoalCompletion}%
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
