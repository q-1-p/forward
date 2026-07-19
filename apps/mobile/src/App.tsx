import { useState } from "react";
import "./app.css";
import { AddTaskSheet } from "./components/add-task-sheet";
import { type AppView, Footer } from "./components/footer";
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
  const [_openRoutineId, setOpenRoutineId] = useState<string | null>(null);
  const {
    tasks,
    startTask,
    finishTask,
    addTask,
    updateTaskDetails,
    deleteTask,
    moveTask,
  } = useTasks();
  const { routines } = useRoutines();

  const openTask = tasks.find((t) => t.id === openTaskId);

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
        onAddTask={() => setIsAdding(true)}
      />

      {isAdding && (
        <AddTaskSheet
          sections={sections}
          dailySections={dailySections}
          onSubmit={addTask}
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
    </div>
  );
}

export default App;
