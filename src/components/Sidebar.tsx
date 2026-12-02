import {
  Bell,
  Calendar,
  CheckSquare,
  Cloud,
  CloudOff,
  Folder,
  Moon,
  RefreshCw,
  Sun,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { SyncState } from '../hooks/usePlannerStore';
import type { Task, ViewTab } from '../types/planner';

interface SidebarProps {
  activeView: ViewTab;
  onSelectView: (view: ViewTab) => void;
  projects: string[];
  selectedProject: string;
  onSelectProject: (project: string) => void;
  onAddProject: (name: string) => void;
  tasks: Task[];
  remindersCount: number;
  onOpenReminders: () => void;
  syncId: string;
  syncState: SyncState;
  onOpenSync: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const MOBILE_VIEWS: Array<{ id: ViewTab; label: string; icon: typeof CheckSquare }> = [
  { id: 'today', label: 'Hoy', icon: CheckSquare },
  { id: 'goals', label: 'Objetivos', icon: Target },
  { id: 'calendar', label: 'Calendario', icon: Calendar },
  { id: 'analytics', label: 'Estadísticas', icon: TrendingUp },
];

export function Sidebar({
  activeView,
  onSelectView,
  projects,
  selectedProject,
  onSelectProject,
  onAddProject,
  tasks,
  remindersCount,
  onOpenReminders,
  syncId,
  syncState,
  onOpenSync,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [addingProject, setAddingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const pendingCountAll = tasks.filter((t) => !t.completed).length;

  const handleCreateProject = (e: FormEvent) => {
    e.preventDefault();
    const clean = newProjectName.trim();
    if (!clean) return;
    onAddProject(clean);
    onSelectProject(clean);
    setNewProjectName('');
    setAddingProject(false);
  };

  const content = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5 dark:bg-slate-950">
      <div className="space-y-6">
        {/* Mobile Header & View Switcher */}
        <div className="md:hidden space-y-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Vistas principales
            </span>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Cerrar menú"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-1">
            {MOBILE_VIEWS.map((view) => {
              const Icon = view.icon;
              const active = activeView === view.id;
              return (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => {
                    onSelectView(view.id);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{view.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Smart Reminders Action */}
        <div>
          <p className="px-2 text-xs font-medium text-slate-500 dark:text-slate-400">Asistente de ritmo</p>
          <button
            type="button"
            onClick={() => {
              onOpenReminders();
              onCloseMobile();
            }}
            className="mt-2 flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            <span className="flex items-center gap-2.5 truncate">
              <Bell className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="truncate">Recordatorios</span>
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
              {remindersCount}
            </span>
          </button>
        </div>

        {/* Projects Filter */}
        <div>
          <div className="flex items-center justify-between px-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Proyectos</p>
            <button
              type="button"
              onClick={() => setAddingProject((v) => !v)}
              title="Crear nuevo proyecto"
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {addingProject ? 'Cerrar' : '+ Nuevo'}
            </button>
          </div>
          {addingProject && (
            <form onSubmit={handleCreateProject} className="mt-2 flex gap-1.5 px-1">
              <input
                type="text"
                autoFocus
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="Nombre..."
                className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="rounded-md bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap dark:bg-indigo-500"
              >
                Crear
              </button>
            </form>
          )}
          <div className="mt-2 space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onSelectProject('all');
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors ${
                selectedProject === 'all'
                  ? 'bg-slate-100 font-semibold text-slate-900 dark:bg-slate-900 dark:text-slate-50'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900/60 dark:hover:text-slate-200'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Folder className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <span className="truncate">Todos</span>
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {pendingCountAll}
              </span>
            </button>

            {projects.map((project) => {
              const count = tasks.filter((t) => !t.completed && t.project === project).length;
              const active = selectedProject === project;
              return (
                <button
                  key={project}
                  type="button"
                  onClick={() => {
                    onSelectProject(project);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors ${
                    active
                      ? 'bg-slate-100 font-semibold text-slate-900 dark:bg-slate-900 dark:text-slate-50'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900/60 dark:hover:text-slate-200'
                  }`}
                >
                  <span className="truncate pl-1">{project}</span>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Workspace Tools: Multi-device Sync & Theme Switch */}
      <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            onOpenSync();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-left text-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:hover:bg-slate-900"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
              {syncState === 'syncing' ? (
                <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-500" />
              ) : syncState === 'error' ? (
                <CloudOff className="h-3.5 w-3.5 shrink-0 text-rose-500" />
              ) : (
                <Cloud className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              <span className="truncate">Sincronización</span>
            </div>
            <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500 truncate dark:text-slate-400">
              {syncId} · {syncState === 'error' ? 'Sin conexión' : syncState === 'syncing' ? 'Guardando' : 'Al día'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-slate-300 dark:hover:bg-slate-900"
        >
          <span className="flex items-center gap-2.5 whitespace-nowrap">
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 shrink-0 text-slate-600" />
            )}
            <span>{theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}</span>
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 md:block dark:border-slate-800">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-200 shadow-xl dark:border-slate-800">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
