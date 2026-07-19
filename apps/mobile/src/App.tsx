import { useState } from "react";
import "./App.css";
import { RoutineAddSheet } from "./components/domain/routine/routine-add-sheet";
import { RoutineDetailSheet } from "./components/domain/routine/routine-detail-sheet";
import { type AppView, SiteFooter } from "./components/domain/site/site-footer";
import { TaskAddSheet } from "./components/domain/task/task-add-sheet";
import { TaskDetailSheet } from "./components/domain/task/task-detail-sheet";
import { useRoutines } from "./hooks/use-routines";
import { useTasks } from "./hooks/use-tasks";
import { useTodaySections } from "./hooks/use-today-sections";
import { api } from "./lib/api";
import { getToken, setToken } from "./lib/auth";
import { LoginPage } from "./pages/login-page";
import { RoutinePage } from "./pages/routine-page";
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
  const [isAdding, setIsAdding] = useState(false);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [openRoutineId, setOpenRoutineId] = useState<string | null>(null);
  const { sections, dailySections } = useTodaySections();
  const {
    tasks,
    startTask,
    finishTask,
    addTask,
    updateTaskDetails,
    deleteTask,
    moveTask,
  } = useTasks();
  const { routines, addRoutine, updateRoutine, deleteRoutine } =
    useRoutines(sections);

  const openTask = tasks.find((t) => t.id === openTaskId);
  const openRoutine = routines.find((r) => r.id === openRoutineId);

  return (
    <div className="app">
      <div className="app__content">
        {view === "task" ? (
          <TodayPage
            sections={sections}
            dailySections={dailySections}
            tasks={tasks}
            onStartTask={startTask}
            onFinishTask={finishTask}
            onOpenTask={setOpenTaskId}
            onMoveTask={moveTask}
          />
        ) : (
          <RoutinePage routines={routines} onOpenRoutine={setOpenRoutineId} />
        )}
      </div>

      <SiteFooter
        active={view}
        onChange={setView}
        onAdd={() => setIsAdding(true)}
      />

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
