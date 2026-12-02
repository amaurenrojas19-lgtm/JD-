import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  FocusSession,
  PlannerPreferences,
  SmartReminder,
  Task,
  WeeklyGoal,
  WorkspaceSnapshot,
} from '../types/planner';
import { addDays, toDateKey } from '../utils/dates';
import { createEmptySnapshot, createInitialSnapshot } from '../utils/seedData';
import { computeSmartReminders } from '../utils/smartReminders';

const STORAGE_KEY = 'jd_tasks_planner_snapshot_v1';

export type SyncState = 'idle' | 'syncing' | 'synced' | 'error';

function loadLocalSnapshot(): WorkspaceSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceSnapshot;
      if (parsed && Array.isArray(parsed.tasks) && Array.isArray(parsed.goals)) {
        return parsed;
      }
    }
  } catch {
    // fallback to seed
  }
  const initial = createInitialSnapshot();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

export function usePlannerStore() {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>(() => loadLocalSnapshot());
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [nowTick, setNowTick] = useState(() => new Date());
  const notifiedIdsRef = useRef<Set<string>>(new Set());
  const pushTimeoutRef = useRef<number | null>(null);
  const isPullingRef = useRef(false);

  // Tick every 30s so smart reminders & countdowns stay live
  useEffect(() => {
    const interval = window.setInterval(() => setNowTick(new Date()), 30000);
    return () => window.clearInterval(interval);
  }, []);

  // Apply dark/light mode class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (snapshot.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [snapshot.preferences.theme]);

  // Persist locally on every snapshot change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // ignore quota error
    }
  }, [snapshot]);

  const pushToServer = useCallback(async (data: WorkspaceSnapshot, force = false) => {
    setSyncState('syncing');
    setSyncError(null);
    try {
      const url = `/api/workspaces/${encodeURIComponent(data.syncId)}${force ? '?force=1' : ''}`;
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.status === 409) {
        const body = await res.json();
        if (body.serverSnapshot) {
          isPullingRef.current = true;
          setSnapshot(body.serverSnapshot);
          setLastSyncedAt(Date.now());
          setSyncState('synced');
          window.setTimeout(() => {
            isPullingRef.current = false;
          }, 150);
          return;
        }
      }
      if (!res.ok) {
        throw new Error('Error al sincronizar con el servidor');
      }
      setLastSyncedAt(Date.now());
      setSyncState('synced');
    } catch (err) {
      setSyncState('error');
      setSyncError(err instanceof Error ? err.message : 'Sin conexión');
    }
  }, []);

  const pullFromServer = useCallback(async (syncId: string, onlyIfNewer = true) => {
    try {
      const res = await fetch(`/api/workspaces/${encodeURIComponent(syncId)}?optional=1`);
      if (!res.ok) {
        throw new Error('No se pudo conectar con el servidor de sincronización');
      }
      const data = (await res.json()) as { found: boolean; snapshot?: WorkspaceSnapshot };
      if (!data.found || !data.snapshot) {
        return { found: false as const };
      }
      const remote = data.snapshot;
      setSnapshot((prev) => {
        if (!onlyIfNewer || remote.updatedAt > prev.updatedAt || prev.syncId !== remote.syncId) {
          isPullingRef.current = true;
          window.setTimeout(() => {
            isPullingRef.current = false;
          }, 150);
          return remote;
        }
        return prev;
      });
      setLastSyncedAt(Date.now());
      setSyncState('synced');
      setSyncError(null);
      return { found: true as const, remote };
    } catch (err) {
      setSyncState('error');
      setSyncError(err instanceof Error ? err.message : 'Error de red');
      return { found: false as const };
    }
  }, []);

  // Check URL ?sync=CODE on initial mount, or initialize current syncId on server
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlSync = params.get('sync')?.trim().toUpperCase();

    if (urlSync && /^[A-Z0-9-]{4,32}$/.test(urlSync)) {
      pullFromServer(urlSync, false).then((result) => {
        if (!result.found) {
          // Create new workspace under requested code
          setSnapshot((prev) => {
            const next = { ...prev, syncId: urlSync, updatedAt: Date.now() };
            pushToServer(next, true);
            return next;
          });
        }
      });
    } else {
      pullFromServer(snapshot.syncId, true).then((result) => {
        if (!result.found) {
          pushToServer(snapshot, true);
        }
      });
    }
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced auto-push whenever snapshot mutates locally
  useEffect(() => {
    if (isPullingRef.current) return;
    if (pushTimeoutRef.current) {
      window.clearTimeout(pushTimeoutRef.current);
    }
    pushTimeoutRef.current = window.setTimeout(() => {
      pushToServer(snapshot);
    }, 650);

    return () => {
      if (pushTimeoutRef.current) {
        window.clearTimeout(pushTimeoutRef.current);
      }
    };
  }, [snapshot, pushToServer]);

  // Periodic background pull every 20s to keep multiple devices in sync
  useEffect(() => {
    const interval = window.setInterval(() => {
      pullFromServer(snapshot.syncId, true);
    }, 20000);
    return () => window.clearInterval(interval);
  }, [snapshot.syncId, pullFromServer]);

  const mutate = useCallback((updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot) => {
    setSnapshot((prev) => {
      const next = updater(prev);
      return { ...next, updatedAt: Date.now() };
    });
  }, []);

  // Task operations
  const addTask = useCallback(
    (input: Omit<Task, 'id' | 'createdAt' | 'postponeCount' | 'completed'>) => {
      const newTask: Task = {
        ...input,
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        completed: false,
        postponeCount: 0,
        createdAt: new Date().toISOString(),
      };
      mutate((prev) => ({
        ...prev,
        projects: prev.projects.includes(input.project) ? prev.projects : [...prev.projects, input.project],
        tasks: [newTask, ...prev.tasks],
      }));
      return newTask;
    },
    [mutate]
  );

  const updateTask = useCallback(
    (taskId: string, patch: Partial<Task>) => {
      mutate((prev) => ({
        ...prev,
        projects:
          patch.project && !prev.projects.includes(patch.project)
            ? [...prev.projects, patch.project]
            : prev.projects,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
      }));
    },
    [mutate]
  );

  const toggleTaskComplete = useCallback(
    (taskId: string) => {
      mutate((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const nextCompleted = !t.completed;
          return {
            ...t,
            completed: nextCompleted,
            completedAt: nextCompleted ? new Date().toISOString() : undefined,
          };
        }),
      }));
    },
    [mutate]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      mutate((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));
    },
    [mutate]
  );

  const postponeTask = useCallback(
    (taskId: string, daysToAdd = 1) => {
      mutate((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const baseDate = t.dueDate < toDateKey(new Date()) ? toDateKey(new Date()) : t.dueDate;
          return {
            ...t,
            dueDate: addDays(baseDate, daysToAdd),
            postponeCount: t.postponeCount + 1,
          };
        }),
      }));
    },
    [mutate]
  );

  const snoozeTaskOneHour = useCallback(
    (taskId: string) => {
      mutate((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const now = new Date();
          const target = new Date(now.getTime() + 60 * 60000);
          const hh = String(target.getHours()).padStart(2, '0');
          const mm = String(target.getMinutes()).padStart(2, '0');
          return {
            ...t,
            dueDate: toDateKey(target),
            dueTime: `${hh}:${mm}`,
            postponeCount: t.postponeCount + 1,
          };
        }),
      }));
    },
    [mutate]
  );

  const toggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      mutate((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)),
          };
        }),
      }));
    },
    [mutate]
  );

  // Weekly Goal operations
  const addGoal = useCallback(
    (input: Omit<WeeklyGoal, 'id' | 'createdAt'>) => {
      const newGoal: WeeklyGoal = {
        ...input,
        id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      mutate((prev) => ({
        ...prev,
        projects: prev.projects.includes(input.project) ? prev.projects : [...prev.projects, input.project],
        goals: [newGoal, ...prev.goals],
      }));
      return newGoal;
    },
    [mutate]
  );

  const updateGoal = useCallback(
    (goalId: string, patch: Partial<WeeklyGoal>) => {
      mutate((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => (g.id === goalId ? { ...g, ...patch } : g)),
      }));
    },
    [mutate]
  );

  const toggleMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      mutate((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== goalId) return g;
          return {
            ...g,
            milestones: g.milestones.map((m) => (m.id === milestoneId ? { ...m, done: !m.done } : m)),
          };
        }),
      }));
    },
    [mutate]
  );

  const deleteGoal = useCallback(
    (goalId: string) => {
      mutate((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== goalId),
        tasks: prev.tasks.map((t) => (t.goalId === goalId ? { ...t, goalId: undefined } : t)),
      }));
    },
    [mutate]
  );

  // Focus session logging
  const logFocusSession = useCallback(
    (minutes: number, task?: Task | null) => {
      if (minutes <= 0) return;
      const session: FocusSession = {
        id: `fs-${Date.now()}`,
        taskId: task?.id,
        taskTitle: task?.title || 'Sesión de enfoque libre',
        project: task?.project || 'General',
        minutes,
        completedAt: new Date().toISOString(),
      };
      mutate((prev) => ({
        ...prev,
        focusSessions: [session, ...prev.focusSessions],
      }));
    },
    [mutate]
  );

  // Preferences & Theme
  const toggleTheme = useCallback(() => {
    mutate((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        theme: prev.preferences.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, [mutate]);

  const updatePreferences = useCallback(
    (patch: Partial<PlannerPreferences>) => {
      mutate((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ...patch },
      }));
    },
    [mutate]
  );

  const dismissReminder = useCallback(
    (reminderId: string) => {
      mutate((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          dismissedReminderIds: [...prev.preferences.dismissedReminderIds.slice(-40), reminderId],
        },
      }));
    },
    [mutate]
  );

  // Smart Reminders
  const smartReminders: SmartReminder[] = useMemo(
    () => computeSmartReminders(snapshot.tasks, snapshot.goals, snapshot.preferences.dismissedReminderIds, nowTick),
    [snapshot.tasks, snapshot.goals, snapshot.preferences.dismissedReminderIds, nowTick]
  );

  // Trigger browser notifications for urgent scheduled reminders when enabled
  useEffect(() => {
    if (!snapshot.preferences.browserNotifications) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    for (const r of smartReminders) {
      if (r.kind === 'scheduled' && !notifiedIdsRef.current.has(r.id)) {
        notifiedIdsRef.current.add(r.id);
        try {
          new Notification(r.title, { body: r.detail });
        } catch {
          // ignore if blocked by iframe context
        }
      }
    }
  }, [smartReminders, snapshot.preferences.browserNotifications]);

  // Multi-device Sync actions
  const connectSyncCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      const code = rawCode.trim().toUpperCase();
      if (!/^[A-Z0-9-]{4,32}$/.test(code)) {
        return { ok: false, message: 'El código debe tener entre 4 y 32 caracteres (letras, números o guiones).' };
      }

      const result = await pullFromServer(code, false);
      if (result.found) {
        return { ok: true, message: `Espacio ${code} sincronizado correctamente.` };
      }

      // If not found on server yet, register current workspace under this code
      const next = { ...snapshot, syncId: code, updatedAt: Date.now() };
      setSnapshot(next);
      await pushToServer(next, true);
      return { ok: true, message: `Código ${code} creado y vinculado en este dispositivo.` };
    },
    [pullFromServer, pushToServer, snapshot]
  );

  const syncNow = useCallback(async () => {
    await pushToServer(snapshot);
    await pullFromServer(snapshot.syncId, true);
  }, [pushToServer, pullFromServer, snapshot]);

  const importSnapshotJson = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText) as WorkspaceSnapshot;
        if (!parsed || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.goals)) {
          return false;
        }
        const merged: WorkspaceSnapshot = {
          ...parsed,
          syncId: snapshot.syncId,
          updatedAt: Date.now(),
        };
        setSnapshot(merged);
        pushToServer(merged, true);
        return true;
      } catch {
        return false;
      }
    },
    [pushToServer, snapshot.syncId]
  );

  const resetToEmpty = useCallback(() => {
    const empty = createEmptySnapshot(snapshot.syncId, snapshot.preferences.theme);
    setSnapshot(empty);
    pushToServer(empty, true);
  }, [pushToServer, snapshot.preferences.theme, snapshot.syncId]);

  const restoreSampleData = useCallback(() => {
    const sample = createInitialSnapshot(snapshot.syncId);
    sample.preferences.theme = snapshot.preferences.theme;
    setSnapshot(sample);
    pushToServer(sample, true);
  }, [pushToServer, snapshot.preferences.theme, snapshot.syncId]);

  const addProject = useCallback(
    (name: string) => {
      const clean = name.trim();
      if (!clean) return;
      mutate((prev) => ({
        ...prev,
        projects: prev.projects.includes(clean) ? prev.projects : [...prev.projects, clean],
      }));
    },
    [mutate]
  );

  return {
    snapshot,
    smartReminders,
    syncState,
    lastSyncedAt,
    syncError,
    addTask,
    updateTask,
    toggleTaskComplete,
    deleteTask,
    postponeTask,
    snoozeTaskOneHour,
    toggleSubtask,
    addGoal,
    updateGoal,
    toggleMilestone,
    deleteGoal,
    addProject,
    logFocusSession,
    toggleTheme,
    updatePreferences,
    dismissReminder,
    connectSyncCode,
    syncNow,
    importSnapshotJson,
    resetToEmpty,
    restoreSampleData,
  };
}
