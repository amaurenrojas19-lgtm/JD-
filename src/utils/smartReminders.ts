import type { SmartReminder, Task, WeeklyGoal } from '../types/planner';
import { addDays, getMinutesUntilDue, getMondayOfWeek, isTaskOverdue, toDateKey } from './dates';

export function computeSmartReminders(
  tasks: Task[],
  goals: WeeklyGoal[],
  dismissedIds: string[],
  now = new Date()
): SmartReminder[] {
  const reminders: SmartReminder[] = [];
  const todayKey = toDateKey(now);
  const currentMonday = getMondayOfWeek(now);
  const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay(); // 1 (Lun) .. 7 (Dom)

  // 1. Scheduled upcoming reminders
  for (const task of tasks) {
    if (task.completed || task.reminderMinutesBefore === null) continue;
    const minsLeft = getMinutesUntilDue(task.dueDate, task.dueTime, now);
    if (minsLeft === null) continue;

    if (minsLeft >= 0 && minsLeft <= task.reminderMinutesBefore) {
      const id = `sched_${task.id}_${task.dueDate}_${task.dueTime || ''}`;
      reminders.push({
        id,
        kind: 'scheduled',
        severity: minsLeft <= 15 ? 'urgent' : 'warning',
        title: `Recordatorio: ${task.title}`,
        detail:
          minsLeft === 0
            ? `Vence ahora mismo (${task.dueTime}) · ${task.project}`
            : `Vence en ${minsLeft} min (${task.dueTime}) · ${task.project}`,
        taskId: task.id,
        actionLabel: 'Iniciar enfoque',
        createdAt: now.toISOString(),
      });
    }
  }

  // 2. Overdue critical tasks
  const overdueTasks = tasks
    .filter((t) => isTaskOverdue(t.dueDate, t.dueTime, t.completed, now))
    .sort((a, b) => {
      const pWeight = { high: 3, medium: 2, low: 1 };
      return pWeight[b.priority] - pWeight[a.priority];
    });

  for (const task of overdueTasks.slice(0, 4)) {
    const id = `overdue_${task.id}_${todayKey}`;
    reminders.push({
      id,
      kind: 'overdue',
      severity: task.priority === 'high' ? 'urgent' : 'warning',
      title: `Tarea vencida: ${task.title}`,
      detail: `${task.project} · Programada para ${task.dueDate}${task.dueTime ? ` ${task.dueTime}` : ''}`,
      taskId: task.id,
      actionLabel: 'Atender ahora',
      createdAt: now.toISOString(),
    });
  }

  // 3. Anti-procrastination nudges (postponed >= 2 times)
  const postponedTasks = tasks.filter((t) => !t.completed && t.postponeCount >= 2);
  for (const task of postponedTasks.slice(0, 3)) {
    const id = `procrastination_${task.id}_${task.postponeCount}`;
    reminders.push({
      id,
      kind: 'procrastination',
      severity: 'warning',
      title: `Posposición detectada (${task.postponeCount}x): ${task.title}`,
      detail: `Sugerencia: dedica un sprint breve de 15 min o divide esta tarea en un primer paso concreto.`,
      taskId: task.id,
      actionLabel: 'Sprint 15 min',
      createdAt: now.toISOString(),
    });
  }

  // 4. Weekly goal pacing alerts (from Wednesday onward if progress < 40%)
  if (dayOfWeek >= 3) {
    const weekGoals = goals.filter((g) => g.weekStart === currentMonday);
    const weekEnd = addDays(currentMonday, 6);

    for (const goal of weekGoals) {
      const linkedTasks = tasks.filter(
        (t) => t.goalId === goal.id || (t.project === goal.project && t.dueDate >= currentMonday && t.dueDate <= weekEnd)
      );
      if (linkedTasks.length === 0 && goal.milestones.length === 0) continue;

      const totalItems = linkedTasks.length + goal.milestones.length;
      const doneItems =
        linkedTasks.filter((t) => t.completed).length + goal.milestones.filter((m) => m.done).length;
      const ratio = totalItems > 0 ? doneItems / totalItems : 0;
      const expectedRatio = dayOfWeek / 7;

      if (ratio + 0.25 < expectedRatio && ratio < 0.75) {
        const id = `goal_pace_${goal.id}_${todayKey}`;
        reminders.push({
          id,
          kind: 'goal_pace',
          severity: 'info',
          title: `Ritmo semanal bajo: ${goal.title}`,
          detail: `Llevas ${Math.round(ratio * 100)}% completado (${doneItems}/${totalItems} elementos). Agenda un bloque hoy para mantener la meta.`,
          goalId: goal.id,
          actionLabel: 'Ver objetivo',
          createdAt: now.toISOString(),
        });
      }
    }
  }

  const dismissedSet = new Set(dismissedIds);
  const severityOrder = { urgent: 0, warning: 1, info: 2 };

  return reminders
    .filter((r) => !dismissedSet.has(r.id))
    .sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
}
