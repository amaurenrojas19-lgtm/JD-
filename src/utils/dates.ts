export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function getMondayOfWeek(dateInput: Date | string = new Date()): string {
  const d = typeof dateInput === 'string' ? parseDateKey(dateInput) : new Date(dateInput);
  d.setHours(12, 0, 0, 0);
  const day = d.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return toDateKey(d);
}

export function getWeekDays(mondayKey: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(mondayKey, i));
}

export function formatRelativeDateEs(dateKey: string, todayKey = toDateKey(new Date())): string {
  if (dateKey === todayKey) return 'Hoy';
  if (dateKey === addDays(todayKey, 1)) return 'Mañana';
  if (dateKey === addDays(todayKey, -1)) return 'Ayer';

  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatFullDateEs(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatWeekRangeEs(mondayKey: string): string {
  const start = parseDateKey(mondayKey);
  const end = parseDateKey(addDays(mondayKey, 6));
  const startStr = start.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const endStr = end.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${startStr} – ${endStr}`;
}

export function formatMonthTitleEs(year: number, monthIndex: number): string {
  const d = new Date(year, monthIndex, 15);
  const raw = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function getMonthGridDays(year: number, monthIndex: number): Array<{ dateKey: string; inCurrentMonth: boolean }> {
  const firstDay = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  const startWeekday = firstDay.getDay(); // 0=Sun .. 6=Sat
  const offsetToMonday = startWeekday === 0 ? -6 : 1 - startWeekday;
  const gridStart = new Date(year, monthIndex, 1 + offsetToMonday, 12, 0, 0, 0);

  return Array.from({ length: 42 }, (_, idx) => {
    const cell = new Date(gridStart);
    cell.setDate(gridStart.getDate() + idx);
    return {
      dateKey: toDateKey(cell),
      inCurrentMonth: cell.getMonth() === monthIndex,
    };
  });
}

export function isTaskOverdue(dueDate: string, dueTime: string | undefined, completed: boolean, now = new Date()): boolean {
  if (completed) return false;
  const todayKey = toDateKey(now);
  if (dueDate < todayKey) return true;
  if (dueDate > todayKey) return false;
  if (!dueTime) return false;

  const [hh, mm] = dueTime.split(':').map(Number);
  const dueMinutes = (hh || 0) * 60 + (mm || 0);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return currentMinutes > dueMinutes;
}

export function getMinutesUntilDue(dueDate: string, dueTime: string | undefined, now = new Date()): number | null {
  if (!dueTime) return null;
  const [y, m, d] = dueDate.split('-').map(Number);
  const [hh, mm] = dueTime.split(':').map(Number);
  const due = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
  return Math.round((due.getTime() - now.getTime()) / 60000);
}
