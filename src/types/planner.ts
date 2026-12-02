export type TaskPriority = 'high' | 'medium' | 'low';

export type ViewTab = 'today' | 'goals' | 'calendar' | 'analytics';

export type TaskStatusFilter = 'all' | 'pending' | 'completed' | 'overdue';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes?: string;
  project: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  priority: TaskPriority;
  estimatedMinutes: number;
  reminderMinutesBefore: number | null; // e.g., 15, 30, 60, 1440 or null
  goalId?: string;
  completed: boolean;
  completedAt?: string; // ISO string
  postponeCount: number;
  subtasks: Subtask[];
  createdAt: string; // ISO string
}

export interface GoalMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface WeeklyGoal {
  id: string;
  title: string;
  description?: string;
  project: string;
  weekStart: string; // Monday YYYY-MM-DD
  targetHours: number;
  milestones: GoalMilestone[];
  createdAt: string;
}

export interface FocusSession {
  id: string;
  taskId?: string;
  taskTitle: string;
  project: string;
  minutes: number;
  completedAt: string; // ISO string
}

export type ReminderSeverity = 'urgent' | 'warning' | 'info';

export type ReminderKind = 'scheduled' | 'overdue' | 'procrastination' | 'goal_pace';

export interface SmartReminder {
  id: string;
  kind: ReminderKind;
  severity: ReminderSeverity;
  title: string;
  detail: string;
  taskId?: string;
  goalId?: string;
  actionLabel: string;
  createdAt: string;
}

export interface PlannerPreferences {
  theme: 'dark' | 'light';
  weeklyFocusCapacityHours: number;
  browserNotifications: boolean;
  defaultFocusMinutes: number;
  dismissedReminderIds: string[];
}

export interface WorkspaceSnapshot {
  syncId: string;
  tasks: Task[];
  goals: WeeklyGoal[];
  focusSessions: FocusSession[];
  projects: string[];
  preferences: PlannerPreferences;
  updatedAt: number;
}
