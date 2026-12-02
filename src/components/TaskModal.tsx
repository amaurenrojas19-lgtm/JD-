import { Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { Subtask, Task, TaskPriority, WeeklyGoal } from '../types/planner';
import { toDateKey } from '../utils/dates';

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: Omit<Task, 'id' | 'createdAt' | 'postponeCount' | 'completed'>, editingId?: string) => void;
  editingTask: Task | null;
  defaultDate?: string;
  defaultGoalId?: string;
  projects: string[];
  goals: WeeklyGoal[];
}

export function TaskModal({
  open,
  onClose,
  onSave,
  editingTask,
  defaultDate,
  defaultGoalId,
  projects,
  goals,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [project, setProject] = useState(projects[0] || 'General');
  const [customProject, setCustomProject] = useState('');
  const [dueDate, setDueDate] = useState(defaultDate || toDateKey(new Date()));
  const [dueTime, setDueTime] = useState('18:00');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState<number | null>(30);
  const [goalId, setGoalId] = useState<string>('');
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtask, setNewSubtask] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setNotes(editingTask.notes || '');
      setProject(editingTask.project);
      setCustomProject('');
      setDueDate(editingTask.dueDate);
      setDueTime(editingTask.dueTime || '');
      setPriority(editingTask.priority);
      setEstimatedMinutes(editingTask.estimatedMinutes);
      setReminderMinutesBefore(editingTask.reminderMinutesBefore);
      setGoalId(editingTask.goalId || '');
      setSubtasks(editingTask.subtasks || []);
    } else {
      setTitle('');
      setNotes('');
      setProject(projects[0] || 'General');
      setCustomProject('');
      setDueDate(defaultDate || toDateKey(new Date()));
      setDueTime('18:00');
      setPriority('medium');
      setEstimatedMinutes(30);
      setReminderMinutesBefore(30);
      setGoalId(defaultGoalId || '');
      setSubtasks([]);
    }
    setNewSubtask('');
  }, [open, editingTask, defaultDate, defaultGoalId, projects]);

  if (!open) return null;

  const handleAddSubtask = () => {
    const clean = newSubtask.trim();
    if (!clean) return;
    setSubtasks((prev) => [...prev, { id: `sub-${Date.now()}-${prev.length}`, title: clean, done: false }]);
    setNewSubtask('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const finalProject = customProject.trim() || project || 'General';
    onSave(
      {
        title: cleanTitle,
        notes: notes.trim() || undefined,
        project: finalProject,
        dueDate,
        dueTime: dueTime.trim() || undefined,
        priority,
        estimatedMinutes: Math.max(5, Number(estimatedMinutes) || 25),
        reminderMinutesBefore,
        goalId: goalId || undefined,
        subtasks,
      },
      editingTask?.id
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <h2 id="task-modal-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            {editingTask ? 'Editar tarea' : 'Nueva tarea'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Título de la tarea
            </label>
            <input
              id="task-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Cerrar entrega de diseño para cliente"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-project" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Proyecto
              </label>
              <select
                id="task-project"
                value={project}
                onChange={(e) => setProject(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {projects.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
                <option value="__new__">+ Crear nuevo proyecto</option>
              </select>
              {project === '__new__' && (
                <input
                  type="text"
                  value={customProject}
                  onChange={(e) => setCustomProject(e.target.value)}
                  placeholder="Nombre del nuevo proyecto"
                  className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              )}
            </div>

            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Prioridad
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="high">Alta (Crítica)</option>
                <option value="medium">Media (Normal)</option>
                <option value="low">Baja (Opcional)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="task-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Fecha límite
              </label>
              <input
                id="task-date"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="task-time" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Hora
              </label>
              <input
                id="task-time"
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="task-duration" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Estimación (min)
              </label>
              <input
                id="task-duration"
                type="number"
                min={5}
                max={480}
                step={5}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-reminder" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Recordatorio inteligente
              </label>
              <select
                id="task-reminder"
                value={reminderMinutesBefore === null ? 'none' : String(reminderMinutesBefore)}
                onChange={(e) => setReminderMinutesBefore(e.target.value === 'none' ? null : Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="15">15 minutos antes</option>
                <option value="30">30 minutos antes</option>
                <option value="60">1 hora antes</option>
                <option value="1440">1 día antes</option>
                <option value="none">Sin recordatorio programado</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-goal" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Vincular a objetivo semanal
              </label>
              <select
                id="task-goal"
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="">Sin objetivo vinculado</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Subtasks / Breakdown to fight procrastination */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Pasos pequeños (divide tareas complejas para evitar bloqueos)
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Añadir primer paso accionable..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Añadir</span>
              </button>
            </div>
            {subtasks.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {subtasks.map((sub) => (
                  <li
                    key={sub.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-800"
                  >
                    <span className="truncate text-slate-700 dark:text-slate-300">{sub.title}</span>
                    <button
                      type="button"
                      onClick={() => setSubtasks((prev) => prev.filter((s) => s.id !== sub.id))}
                      aria-label="Eliminar paso"
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label htmlFor="task-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Notas opcionales
            </label>
            <textarea
              id="task-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contexto o enlace relevante..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 whitespace-nowrap dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              {editingTask ? 'Guardar cambios' : 'Crear tarea'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
