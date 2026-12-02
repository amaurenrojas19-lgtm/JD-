import { Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { GoalMilestone, WeeklyGoal } from '../types/planner';
import { getMondayOfWeek } from '../utils/dates';

interface GoalModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: Omit<WeeklyGoal, 'id' | 'createdAt'>, editingId?: string) => void;
  editingGoal: WeeklyGoal | null;
  defaultWeekStart?: string;
  projects: string[];
}

export function GoalModal({ open, onClose, onSave, editingGoal, defaultWeekStart, projects }: GoalModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [project, setProject] = useState(projects[0] || 'General');
  const [weekStart, setWeekStart] = useState(defaultWeekStart || getMondayOfWeek());
  const [targetHours, setTargetHours] = useState(8);
  const [milestones, setMilestones] = useState<GoalMilestone[]>([]);
  const [newMilestone, setNewMilestone] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingGoal) {
      setTitle(editingGoal.title);
      setDescription(editingGoal.description || '');
      setProject(editingGoal.project);
      setWeekStart(editingGoal.weekStart);
      setTargetHours(editingGoal.targetHours);
      setMilestones(editingGoal.milestones || []);
    } else {
      setTitle('');
      setDescription('');
      setProject(projects[0] || 'General');
      setWeekStart(defaultWeekStart || getMondayOfWeek());
      setTargetHours(8);
      setMilestones([]);
    }
    setNewMilestone('');
  }, [open, editingGoal, defaultWeekStart, projects]);

  if (!open) return null;

  const handleAddMilestone = () => {
    const clean = newMilestone.trim();
    if (!clean) return;
    setMilestones((prev) => [...prev, { id: `ms-${Date.now()}-${prev.length}`, title: clean, done: false }]);
    setNewMilestone('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    onSave(
      {
        title: cleanTitle,
        description: description.trim() || undefined,
        project,
        weekStart: getMondayOfWeek(weekStart),
        targetHours: Math.max(1, Number(targetHours) || 4),
        milestones,
      },
      editingGoal?.id
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-modal-title"
        className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <h2 id="goal-modal-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            {editingGoal ? 'Editar objetivo semanal' : 'Nuevo objetivo semanal'}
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
            <label htmlFor="goal-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Objetivo principal de la semana
            </label>
            <input
              id="goal-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Completar entrega de prototipo funcional"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="goal-project" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Proyecto
              </label>
              <select
                id="goal-project"
                value={project}
                onChange={(e) => setProject(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {projects.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="goal-week" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Semana (Lunes)
              </label>
              <input
                id="goal-week"
                type="date"
                required
                value={weekStart}
                onChange={(e) => setWeekStart(getMondayOfWeek(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="goal-hours" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Meta de horas
              </label>
              <input
                id="goal-hours"
                type="number"
                min={1}
                max={60}
                value={targetHours}
                onChange={(e) => setTargetHours(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="goal-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Criterio de éxito
            </label>
            <textarea
              id="goal-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="¿Cómo sabrás que este objetivo quedó cumplido al 100%?"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Hitos clave de la semana
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                value={newMilestone}
                onChange={(e) => setNewMilestone(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddMilestone();
                  }
                }}
                placeholder="Ej. Validar pruebas con usuarios"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleAddMilestone}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Añadir</span>
              </button>
            </div>
            {milestones.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {milestones.map((ms) => (
                  <li
                    key={ms.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-800"
                  >
                    <span className="truncate text-slate-700 dark:text-slate-300">{ms.title}</span>
                    <button
                      type="button"
                      onClick={() => setMilestones((prev) => prev.filter((m) => m.id !== ms.id))}
                      aria-label="Eliminar hito"
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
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
              {editingGoal ? 'Guardar objetivo' : 'Crear objetivo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
