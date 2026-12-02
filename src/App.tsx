import { useState } from 'react';
import { AnalyticsView } from './components/AnalyticsView';
import { CalendarView } from './components/CalendarView';
import { GoalModal } from './components/GoalModal';
import { GoalsView } from './components/GoalsView';
import { RemindersDrawer } from './components/RemindersDrawer';
import { Sidebar } from './components/Sidebar';
import { SyncModal } from './components/SyncModal';
import { TaskModal } from './components/TaskModal';
import { TodayView } from './components/TodayView';
import { TopBar } from './components/TopBar';
import { usePlannerStore } from './hooks/usePlannerStore';
import type { SmartReminder, Task, ViewTab, WeeklyGoal } from './types/planner';
import { getMondayOfWeek, toDateKey } from './utils/dates';

export default function App() {
  const {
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
  } = usePlannerStore();

  const [activeView, setActiveView] = useState<ViewTab>('today');
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultTaskDate, setDefaultTaskDate] = useState<string | undefined>(undefined);
  const [defaultTaskGoalId, setDefaultTaskGoalId] = useState<string | undefined>(undefined);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<WeeklyGoal | null>(null);
  const [defaultGoalWeekStart, setDefaultGoalWeekStart] = useState<string>(() => getMondayOfWeek());

  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [activeFocusTask, setActiveFocusTask] = useState<Task | null>(null);

  const openNewTask = (opts?: { dateKey?: string; goalId?: string }) => {
    setEditingTask(null);
    setDefaultTaskDate(opts?.dateKey || toDateKey(new Date()));
    setDefaultTaskGoalId(opts?.goalId);
    setTaskModalOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setDefaultTaskDate(undefined);
    setDefaultTaskGoalId(undefined);
    setTaskModalOpen(true);
  };

  const handleSaveTask = (
    data: Omit<Task, 'id' | 'createdAt' | 'postponeCount' | 'completed'>,
    editingId?: string
  ) => {
    if (editingId) {
      updateTask(editingId, data);
    } else {
      addTask(data);
    }
  };

  const openNewGoal = (weekStart: string) => {
    setEditingGoal(null);
    setDefaultGoalWeekStart(weekStart);
    setGoalModalOpen(true);
  };

  const openEditGoal = (goal: WeeklyGoal) => {
    setEditingGoal(goal);
    setDefaultGoalWeekStart(goal.weekStart);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = (data: Omit<WeeklyGoal, 'id' | 'createdAt'>, editingId?: string) => {
    if (editingId) {
      updateGoal(editingId, data);
    } else {
      addGoal(data);
    }
  };

  const handleFocusTask = (task: Task) => {
    setActiveFocusTask(task);
    setActiveView('today');
  };

  const handleReminderAction = (reminder: SmartReminder) => {
    if (reminder.taskId) {
      const task = snapshot.tasks.find((t) => t.id === reminder.taskId);
      if (task) {
        setActiveFocusTask(task);
        setActiveView('today');
        return;
      }
    }
    if (reminder.goalId) {
      setActiveView('goals');
    }
  };

  return (
    <div id="top" className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onNewTask={() => openNewTask()}
        onToggleMobileSidebar={() => setMobileSidebarOpen(true)}
      />

      <div className="flex flex-1">
        <Sidebar
          activeView={activeView}
          onSelectView={setActiveView}
          projects={snapshot.projects}
          selectedProject={selectedProject}
          onSelectProject={setSelectedProject}
          onAddProject={addProject}
          tasks={snapshot.tasks}
          remindersCount={smartReminders.length}
          onOpenReminders={() => setRemindersOpen(true)}
          syncId={snapshot.syncId}
          syncState={syncState}
          onOpenSync={() => setSyncModalOpen(true)}
          theme={snapshot.preferences.theme}
          onToggleTheme={toggleTheme}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            {activeView === 'today' && (
              <TodayView
                tasks={snapshot.tasks}
                goals={snapshot.goals}
                focusSessions={snapshot.focusSessions}
                smartReminders={smartReminders}
                selectedProject={selectedProject}
                activeFocusTask={activeFocusTask}
                onSelectFocusTask={setActiveFocusTask}
                onToggleTask={toggleTaskComplete}
                onToggleSubtask={toggleSubtask}
                onEditTask={openEditTask}
                onDeleteTask={deleteTask}
                onPostponeTask={postponeTask}
                onSnoozeTaskOneHour={snoozeTaskOneHour}
                onNewTask={() => openNewTask()}
                onOpenReminders={() => setRemindersOpen(true)}
                onCompleteFocusSession={logFocusSession}
              />
            )}

            {activeView === 'goals' && (
              <GoalsView
                goals={snapshot.goals}
                tasks={snapshot.tasks}
                selectedProject={selectedProject}
                weeklyCapacityHours={snapshot.preferences.weeklyFocusCapacityHours}
                onNewGoal={openNewGoal}
                onEditGoal={openEditGoal}
                onDeleteGoal={deleteGoal}
                onToggleMilestone={toggleMilestone}
                onNewTaskForGoal={(goalId) => openNewTask({ goalId })}
                onToggleTask={toggleTaskComplete}
              />
            )}

            {activeView === 'calendar' && (
              <CalendarView
                tasks={snapshot.tasks}
                selectedProject={selectedProject}
                onToggleTask={toggleTaskComplete}
                onEditTask={openEditTask}
                onNewTaskOnDate={(dateKey) => openNewTask({ dateKey })}
                onRescheduleTask={(taskId, newDate) => updateTask(taskId, { dueDate: newDate })}
                onFocusTask={handleFocusTask}
              />
            )}

            {activeView === 'analytics' && (
              <AnalyticsView
                tasks={snapshot.tasks}
                goals={snapshot.goals}
                focusSessions={snapshot.focusSessions}
                projects={snapshot.projects}
              />
            )}
          </div>
        </main>
      </div>

      {/* Modals & Drawers */}
      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSave={handleSaveTask}
        editingTask={editingTask}
        defaultDate={defaultTaskDate}
        defaultGoalId={defaultTaskGoalId}
        projects={snapshot.projects}
        goals={snapshot.goals}
      />

      <GoalModal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        onSave={handleSaveGoal}
        editingGoal={editingGoal}
        defaultWeekStart={defaultGoalWeekStart}
        projects={snapshot.projects}
      />

      <SyncModal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        snapshot={snapshot}
        syncState={syncState}
        lastSyncedAt={lastSyncedAt}
        syncError={syncError}
        onSyncNow={syncNow}
        onConnectCode={connectSyncCode}
        onImportJson={importSnapshotJson}
        onResetEmpty={resetToEmpty}
        onRestoreSample={restoreSampleData}
      />

      <RemindersDrawer
        open={remindersOpen}
        onClose={() => setRemindersOpen(false)}
        reminders={smartReminders}
        browserNotifications={snapshot.preferences.browserNotifications}
        onToggleBrowserNotifications={() =>
          updatePreferences({ browserNotifications: !snapshot.preferences.browserNotifications })
        }
        onActionReminder={handleReminderAction}
        onSnoozeTask={snoozeTaskOneHour}
        onCompleteTask={toggleTaskComplete}
        onDismiss={dismissReminder}
      />
    </div>
  );
}
