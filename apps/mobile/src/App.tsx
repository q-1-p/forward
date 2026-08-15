import { useState } from "react";
import "./App.css";
import {
  api,
  getToken,
  previousFinishedAtOf,
  setToken,
  todayString,
  useToday,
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
    dailySections,
    tasks,
    routines,
    runningTask,
    nextTask,
    addSection,
    updateSection,
    deleteSection,
    startTask,
    finishTask,
    finishAndStartNext,
    restartTask,
    addTask,
    updateTaskDetails,
    setTaskIrregular,
    deleteTask,
    moveTask,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    convertTaskToRoutine,
    refreshAll,
  } = useToday(date);

  const openTask = tasks.find((t) => t.id === openTaskId);
  const openRoutine = routines.find((r) => r.id === openRoutineId);
  const openSection = sections.find((s) => s.id === openSectionId);
  const convertingTask = tasks.find((t) => t.id === convertingTaskId);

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
            onFinishTask={finishTask}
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
          onFinish={() => finishTask(runningTask.id)}
          onFinishAndStartNext={() => {
            if (nextTask === null) return;
            finishAndStartNext(runningTask.id, nextTask.id);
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
          onSave={(changes) => updateRoutine(openRoutine.id, changes)}
          onDelete={() => deleteRoutine(openRoutine.id)}
          onClose={() => setOpenRoutineId(null)}
        />
      )}
    </div>
  );
}

export default App;
