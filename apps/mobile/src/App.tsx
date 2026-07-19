import { useState } from "react";
import "./app.css";
import { AddRoutineSheet } from "./components/add-routine-sheet";
import { AddTaskSheet } from "./components/add-task-sheet";
import { type AppView, Footer } from "./components/footer";
import { RoutineDetailSheet } from "./components/routine-detail-sheet";
import { TaskDetailSheet } from "./components/task-detail-sheet";
import { useRoutines } from "./hooks/use-routines";
import { useTasks } from "./hooks/use-tasks";
import { dailySections, sections } from "./mock-data";
import { RoutinePage } from "./pages/routine-page";
import { TodayPage } from "./pages/today-page";

function App() {
  const [view, setView] = useState<AppView>("task");
  const [isAdding, setIsAdding] = useState(false);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [openRoutineId, setOpenRoutineId] = useState<string | null>(null);
  const {
    tasks,
    startTask,
    finishTask,
    addTask,
    updateTaskDetails,
    deleteTask,
    moveTask,
  } = useTasks();
  const { routines, addRoutine, updateRoutine, deleteRoutine } = useRoutines();

  const openTask = tasks.find((t) => t.id === openTaskId);
  const openRoutine = routines.find((r) => r.id === openRoutineId);

  return (
    <div className="app">
      <div className="app__content">
        {view === "task" ? (
          <TodayPage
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

      <Footer
        active={view}
        onChange={setView}
        onAdd={() => setIsAdding(true)}
      />

      {isAdding && view === "task" && (
        <AddTaskSheet
          sections={sections}
          dailySections={dailySections}
          onSubmit={addTask}
          onClose={() => setIsAdding(false)}
        />
      )}

      {isAdding && view === "routine" && (
        <AddRoutineSheet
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
