import type { Task } from "@task/domain";
import { useState } from "react";
import "./App.css";
import { RoutineAddSheet } from "./components/domain/routine/routine-add-sheet";
import { RoutineDetailSheet } from "./components/domain/routine/routine-detail-sheet";
import { SectionEditSheet } from "./components/domain/section/section-edit-sheet";
import { type AppView, SiteFooter } from "./components/domain/site/site-footer";
import { SiteHeader } from "./components/domain/site/site-header";
import { SiteMenuSheet } from "./components/domain/site/site-menu-sheet";
import { TaskAddSheet } from "./components/domain/task/task-add-sheet";
import { TaskDetailSheet } from "./components/domain/task/task-detail-sheet";
import { TaskFinishSheet } from "./components/domain/task/task-finish-sheet";
import { useRoutines } from "./hooks/use-routines";
import { useSections } from "./hooks/use-sections";
import { useTasks } from "./hooks/use-tasks";
import { useTodaySections } from "./hooks/use-today-sections";
import { api } from "./lib/api";
import { getToken, setToken } from "./lib/auth";
import { todayString } from "./lib/format";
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
  const [finishingTaskId, setFinishingTaskId] = useState<string | null>(null);
  const { sections, addSection, updateSection, deleteSection } = useSections();
  const { dailySections } = useTodaySections(date);
  const {
    tasks,
    startTask,
    finishTask,
    addTask,
    updateTaskDetails,
    deleteTask,
    moveTask,
  } = useTasks(date);
  const { routines, addRoutine, updateRoutine, deleteRoutine } =
    useRoutines(sections);

  const openTask = tasks.find((t) => t.id === openTaskId);
  const openRoutine = routines.find((r) => r.id === openRoutineId);
  const openSection = sections.find((s) => s.id === openSectionId);
  const finishingTask = tasks.find((t) => t.id === finishingTaskId);

  // ルーチンタスクは完了時に「通常通り／イレギュラー」を選ばせる
  const requestFinishTask = (taskId: Task["id"]) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    if (task.routineId === null) {
      finishTask(taskId);
    } else {
      setFinishingTaskId(taskId);
    }
  };

  return (
    <div className="app">
      <SiteHeader view={view} onOpenMenu={() => setIsMenuOpen(true)} />
      <div className="app__content">
        {view === "task" ? (
          <TodayPage
            date={date}
            onChangeDate={setDate}
            sections={sections}
            dailySections={dailySections}
            tasks={tasks}
            onStartTask={startTask}
            onFinishTask={requestFinishTask}
            onOpenTask={setOpenTaskId}
            onMoveTask={moveTask}
          />
        ) : view === "routine" ? (
          <RoutinePage routines={routines} onOpenRoutine={setOpenRoutineId} />
        ) : (
          <SectionPage sections={sections} onOpenSection={setOpenSectionId} />
        )}
      </div>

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

      {finishingTask !== undefined && (
        <TaskFinishSheet
          taskTitle={finishingTask.title}
          onFinish={(isIrregular) => finishTask(finishingTask.id, isIrregular)}
          onClose={() => setFinishingTaskId(null)}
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
          onSave={(changes) => updateTaskDetails(openTask.id, changes)}
          onDelete={() => deleteTask(openTask.id)}
          onClose={() => setOpenTaskId(null)}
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
