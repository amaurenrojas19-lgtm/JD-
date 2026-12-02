import { AlertTriangle, Bell, BellRing, Check, Clock, Play, X } from 'lucide-react';
import type { SmartReminder } from '../types/planner';

interface RemindersDrawerProps {
  open: boolean;
  onClose: () => void;
  reminders: SmartReminder[];
  browserNotifications: boolean;
  onToggleBrowserNotifications: () => void;
  onActionReminder: (reminder: SmartReminder) => void;
  onSnoozeTask: (taskId: string) => void;
  onCompleteTask: (taskId: string) => void;
  onDismiss: (reminderId: string) => void;
}

export function RemindersDrawer({
  open,
  onClose,
  reminders,
  browserNotifications,
  onToggleBrowserNotifications,
  onActionReminder,
  onSnoozeTask,
  onCompleteTask,
  onDismiss,
}: RemindersDrawerProps) {
  if (!open) return null;

  const requestNotifications = async () => {
    if (!browserNotifications && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    onToggleBrowserNotifications();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="reminders-drawer-title"
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 id="reminders-drawer-title" className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
              Recordatorios inteligentes
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Alertas de vencimiento, ritmo semanal y señales de procrastinación.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar recordatorios"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
            <BellRing className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span>Alertas del navegador</span>
          </div>
          <button
            type="button"
            onClick={requestNotifications}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              browserNotifications
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {browserNotifications ? 'Activadas' : 'Activar'}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {reminders.length === 0 ? (
            <div className="rounded-xl border border-slate-200 p-6 text-center dark:border-slate-800">
              <Bell className="mx-auto h-6 w-6 text-slate-400" />
              <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                Todo bajo control por ahora
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                No tienes tareas vencidas, pospuestas en exceso ni entregas inminentes.
              </p>
            </div>
          ) : (
            reminders.map((rem) => {
              const isUrgent = rem.severity === 'urgent';
              const isWarn = rem.severity === 'warning';
              return (
                <div
                  key={rem.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <AlertTriangle
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isUrgent
                            ? 'text-rose-600 dark:text-rose-400'
                            : isWarn
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {rem.kind === 'scheduled'
                            ? 'Recordatorio programado'
                            : rem.kind === 'overdue'
                              ? 'Vencimiento'
                              : rem.kind === 'procrastination'
                                ? 'Alerta anti-procrastinación'
                                : 'Ritmo de objetivo semanal'}
                        </p>
                        <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {rem.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{rem.detail}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDismiss(rem.id)}
                      aria-label="Descartar recordatorio"
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        onActionReminder(rem);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap dark:bg-indigo-500 dark:hover:bg-indigo-600"
                    >
                      <Play className="h-3 w-3" />
                      <span>{rem.actionLabel}</span>
                    </button>

                    {rem.taskId && (
                      <>
                        <button
                          type="button"
                          onClick={() => onSnoozeTask(rem.taskId!)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Clock className="h-3 w-3" />
                          <span>Posponer 1h</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onCompleteTask(rem.taskId!)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 whitespace-nowrap dark:border-slate-700 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                        >
                          <Check className="h-3 w-3" />
                          <span>Completar</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
