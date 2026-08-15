import type { RoutineFrequency, Task } from "@task/domain";
import { useState } from "react";
import "./App.css";
import {
  api,
  getToken,
  nextTaskOf,
  previousFinishedAtOf,
  runningTaskOf,
  setToken,
  todayString,
  useRoutines,
  useSections,
  useTasks,
  useTodaySections,
} from "@task/app-core";
import { PullToRefresh } from "./components/case/pull-to-refresh";
import { RoutineAddSheet } from "./components/domain/routine/routine-add-sheet";
import { RoutineDetailSheet } from "./components/domain/routine/routine-detail-sheet";
import { SectionEditSheet } from "./components/domain/section/section-edit-sheet";
import { type AppView, SiteFooter } from "./components/domain/site/site-footer";
import { SiteHeader } from "./components/domain/site/site-header";
import { SiteMenuSheet } from "./components/domain/site/site-menu-sheet";
import { TaskAddSheet } from "./components/domain/task/task-add-sheet";
import { TaskDetailSheet } from "./components/domain/task/task-detail-sheet";
import { TaskRunningFooter } from "./components/domain/task/task-running-footer";
import { LoginPage } from "./pages/login-page";
import { RoutinePage } from "./pages/routine-page";
import { SectionPage } from "./pages/section-page";
import { TodayPage } from "./pages/today-page";

function App() {
  const [isAuthed, setIsAuthed] = useState(() => getToken() !== null);

  if (!isAuthed) {
    return (
      <LoginPage
        onLogin={async (password) => {
          const { token } = await api.login(password);
          setToken(token);
          setIsAuthed(true);
        }}
      />
    );
  }

  return <Main />;
}

function Main() {
  const [view, setView] = useState<AppView>("task");
  const [date, setDate] = useState(todayString);
  const [isAdding, setIsAdding] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [openRoutineId, setOpenRoutineId] = useState<string | null>(null);
  const [openSectionId, setOpenSectionId] = useState<string | null>(null);
  const [convertingTaskId, setConvertingTaskId] = useState<string | null>(null);
  const {
    sections,
    addSection,
    updateSection,
    deleteSection,
    refetch: refetchSections,
  } = useSections();
  const { dailySections, refetch: refetchDailySections } =
    useTodaySections(date);
  const {
    tasks,
    startTask,
    finishTask,
    finishAndStartNext,
    restartTask,
    addTask,
    updateTaskDetails,
    setTaskIrregular,
    deleteTask,
    moveTask,
    refetch: refetchTasks,
  } = useTasks(date, dailySections);
  const {
    routines,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    refetch: refetchRoutines,
  } = useRoutines(sections);

  const openTask = tasks.find((t) => t.id === openTaskId);
  const openRoutine = routines.find((r) => r.id === openRoutineId);
  const openSection = sections.find((s) => s.id === openSectionId);
  const convertingTask = tasks.find((t) => t.id === convertingTaskId);

  const convertTaskToRoutine = (
    taskId: Task["id"],
    input: {
      name: string;
      estimatedMinutes: number;
      scheduledStartTime: string;
      frequency: RoutineFrequency;
      enabled: boolean;
    },
  ) => {
    api
      .convertTaskToRoutine(taskId, input)
      .then(() => {
        refetchTasks();
        refetchRoutines();
      })
      .catch(console.error);
  };

  // 完了は即時記録。「イレギュラー」の申告はタスク詳細シートの別動線で行う
  const requestFinishTask = (taskId: Task["id"]) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    finishTask(taskId, task.routineId === null ? null : false);
  };

  // 実行中タスクは日付を跨いで探さない（表示中の日付のタスクだけを対象にする）
  const runningTask = runningTaskOf(tasks);
  const nextTask =
    runningTask === null ? null : nextTaskOf(tasks, dailySections, runningTask);

  // 表示中の画面に関わらず全データを取り直す（他端末での変更を含めて最新にする）
  const refreshAll = () =>
    Promise.all([
      refetchSections(),
      refetchDailySections(),
      refetchTasks(),
      refetchRoutines(),
    ]);

  return (
    <div className="app">
      <SiteHeader view={view} onOpenMenu={() => setIsMenuOpen(true)} />
      <PullToRefresh className="app__content" onRefresh={refreshAll}>
        {view === "task" ? (
          <TodayPage
            date={date}
            onChangeDate={setDate}
            sections={sections}
            dailySections={dailySections}
            tasks={tasks}
            onStartTask={startTask}
            onFinishTask={requestFinishTask}
            onRestartTask={restartTask}
            onOpenTask={setOpenTaskId}
            onMoveTask={moveTask}
          />
        ) : view === "routine" ? (
          <RoutinePage routines={routines} onOpenRoutine={setOpenRoutineId} />
        ) : (
          <SectionPage sections={sections} onOpenSection={setOpenSectionId} />
        )}
      </PullToRefresh>

      {runningTask !== null && (
        <TaskRunningFooter
          task={runningTask}
          hasNextTask={nextTask !== null}
          onFinish={() => requestFinishTask(runningTask.id)}
          onFinishAndStartNext={() => {
            if (nextTask === null) return;
            finishAndStartNext(
              runningTask.id,
              nextTask.id,
              runningTask.routineId === null ? null : false,
            );
          }}
          onOpenDetail={() => {
            setView("task");
            setOpenTaskId(runningTask.id);
          }}
        />
      )}

      <SiteFooter
        active={view}
        onChange={setView}
        onAdd={() => setIsAdding(true)}
      />

      {isMenuOpen && (
        <SiteMenuSheet
          onSelect={setView}
          onClose={() => setIsMenuOpen(false)}
        />
      )}

      {isAdding && view === "task" && (
        <TaskAddSheet
          sections={sections}
          dailySections={dailySections}
          onCreateRoutine={addRoutine}
          onSubmit={addTask}
          onClose={() => setIsAdding(false)}
        />
      )}

      {isAdding && view === "routine" && (
        <RoutineAddSheet
          onSubmit={addRoutine}
          onClose={() => setIsAdding(false)}
        />
      )}

      {isAdding && view === "section" && (
        <SectionEditSheet
          onSave={addSection}
          onClose={() => setIsAdding(false)}
        />
      )}

      {openSection !== undefined && (
        <SectionEditSheet
          section={openSection}
          onSave={(changes) => updateSection(openSection.id, changes)}
          onDelete={() => deleteSection(openSection.id)}
          onClose={() => setOpenSectionId(null)}
        />
      )}

      {openTask !== undefined && (
        <TaskDetailSheet
          task={openTask}
          sections={sections}
          dailySections={dailySections}
          previousFinishedAt={previousFinishedAtOf(tasks, openTask)}
          onSave={(changes) => updateTaskDetails(openTask.id, changes)}
          onDelete={() => deleteTask(openTask.id)}
          onToggleIrregular={(isIrregular) =>
            setTaskIrregular(openTask.id, isIrregular)
          }
          onConvertToRoutine={() => {
            setConvertingTaskId(openTask.id);
            setOpenTaskId(null);
          }}
          onClose={() => setOpenTaskId(null)}
        />
      )}

      {convertingTask !== undefined && (
        <RoutineAddSheet
          initialName={convertingTask.title}
          initialEstimatedMinutes={convertingTask.estimatedMinutes}
          onSubmit={(input) => {
            convertTaskToRoutine(convertingTask.id, input);
            setConvertingTaskId(null);
          }}
          onClose={() => setConvertingTaskId(null)}
        />
      )}

      {openRoutine !== undefined && (
        <RoutineDetailSheet
          routine={openRoutine}
          // 名前変更が未来のタスクに波及するため、更新後にタスクを取り直す
          onSave={(changes) =>
            updateRoutine(openRoutine.id, changes).then(refetchTasks)
          }
          onDelete={() => deleteRoutine(openRoutine.id)}
          onClose={() => setOpenRoutineId(null)}
        />
      )}
    </div>
  );
}

export default App;
