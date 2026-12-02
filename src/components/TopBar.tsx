import { Menu, Plus } from 'lucide-react';
import type { ViewTab } from '../types/planner';

interface TopBarProps {
  activeView: ViewTab;
  onSelectView: (view: ViewTab) => void;
  onNewTask: () => void;
  onToggleMobileSidebar: () => void;
}

const NAV_ITEMS: Array<{ id: ViewTab; label: string }> = [
  { id: 'today', label: 'Hoy' },
  { id: 'goals', label: 'Objetivos' },
  { id: 'calendar', label: 'Calendario' },
  { id: 'analytics', label: 'Estadísticas' },
];

export function TopBar({ activeView, onSelectView, onNewTask, onToggleMobileSidebar }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm md:px-6 dark:border-slate-800 dark:bg-slate-950/95">
      {/* Zone 1: Brand Wordmark (single text element) + mobile drawer trigger */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          aria-label="Abrir menú lateral"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600 md:hidden dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <Menu className="h-5 w-5" />
        </button>
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('today');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-50"
        >
          JD Tasks Planner
        </a>
      </div>

      {/* Zone 2: 4 clean single-line text navigation links */}
      <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
              <span
                className={`absolute inset-x-0 -bottom-[13px] h-0.5 transition-opacity duration-150 ${
                  isActive ? 'bg-indigo-600 opacity-100 dark:bg-indigo-400' : 'bg-slate-300 opacity-0'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onNewTask}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 dark:bg-indigo-500 dark:hover:bg-indigo-600"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Nueva tarea</span>
        </button>
      </div>
    </header>
  );
}
