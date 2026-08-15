import {
  api,
  clearToken,
  combineDateAndTime,
  getToken,
  nextTaskOf,
  runningTaskOf,
  setToken,
  todayString,
  useRoutines,
  useSections,
  useTasks,
  useTodaySections,
} from "@task/app-core";
import { DailySection, type Task } from "@task/domain";
import { useState } from "react";
import "./App.css";
import {
  RoutineDialog,
  type RoutineInput,
} from "./components/domain/routine/routine-dialog";
import { SectionEditDialog } from "./components/domain/section/section-edit-dialog";
import {
  type AppView,
  SiteSidebar,
} from "./components/domain/site/site-sidebar";
import { TaskAddDialog } from "./components/domain/task/task-add-dialog";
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
  const [openRoutineId, setOpenRoutineId] = useState<string | null>(null);
  const [openSectionId, setOpenSectionId] = useState<string | null>(null);
  const [convertingTaskId, setConvertingTaskId] = useState<string | null>(null);

  const { sections, addSection, updateSection, deleteSection } = useSections();
  const { dailySections } = useTodaySections(date);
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

  const openRoutine = routines.find((r) => r.id === openRoutineId);
  const openSection = sections.find((s) => s.id === openSectionId);
  const convertingTask = tasks.find((t) => t.id === convertingTaskId);

  const convertTaskToRoutine = (taskId: Task["id"], input: RoutineInput) => {
    api
      .convertTaskToRoutine(taskId, input)
      .then(() => {
        refetchTasks();
        refetchRoutines();
      })
      .catch(console.error);
  };

  // 一覧のセルを直接編集したときの保存。変えた項目だけを差し替える
  const editTask = (
    taskId: Task["id"],
    changes: Partial<Pick<Task, "title" | "estimatedMinutes">>,
  ) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    updateTaskDetails(taskId, {
      title: task.title,
      estimatedMinutes: task.estimatedMinutes,
      dailySectionId: task.dailySectionId,
      startedAt: task.startedAt,
      finishedAt: task.finishedAt,
      ...changes,
    });
  };

  const changeTaskTime = (
    taskId: Task["id"],
    field: "startedAt" | "finishedAt",
    time: string,
  ) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;

    const baseDate =
      dailySections.find((ds) => ds.id === task.dailySectionId)?.date ?? date;
    const value = time === "" ? null : combineDateAndTime(baseDate, time);
    const startedAt = field === "startedAt" ? value : task.startedAt;
    // 開始を消したら終了も消す
    const finishedAt =
      field === "finishedAt"
        ? value
        : startedAt === null
          ? null
          : task.finishedAt;
    // 開始時刻を変えたら、その時刻が属するセクションへ自動で移す
    const matched =
      field === "startedAt" && time !== ""
        ? DailySection.findForTime(dailySections, time)
        : undefined;

    updateTaskDetails(taskId, {
      title: task.title,
      estimatedMinutes: task.estimatedMinutes,
      dailySectionId: matched?.id ?? task.dailySectionId,
      startedAt,
      finishedAt,
    });
  };

  // 完了は即時記録。「イレギュラー」の申告は行の右クリックメニューで行う
  const requestFinishTask = (taskId: Task["id"]) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    finishTask(taskId, task.routineId === null ? null : false);
  };

  // 実行中タスクは表示中の日付のタスクだけを対象にする
  const runningTask = runningTaskOf(tasks);
  const nextTask =
    runningTask === null ? null : nextTaskOf(tasks, dailySections, runningTask);

  return (
    <div className="app">
      <SiteSidebar
        active={view}
        onChange={setView}
        onLogout={() => {
          clearToken();
          window.location.reload();
        }}
      />

      <div className="app__body">
        <div className="app__content">
          {view === "task" ? (
            <TodayPage
              date={date}
              onChangeDate={setDate}
              sections={sections}
              dailySections={dailySections}
              tasks={tasks}
              onAddTask={() => setIsAdding(true)}
              onStartTask={startTask}
              onFinishTask={requestFinishTask}
              onRestartTask={restartTask}
              onChangeTaskTitle={(taskId, title) => editTask(taskId, { title })}
              onChangeTaskEstimate={(taskId, estimatedMinutes) =>
                editTask(taskId, { estimatedMinutes })
              }
              onChangeTaskTime={changeTaskTime}
              onToggleTaskIrregular={setTaskIrregular}
              onConvertTaskToRoutine={setConvertingTaskId}
              onDeleteTask={deleteTask}
              onMoveTask={moveTask}
            />
          ) : view === "routine" ? (
            <RoutinePage
              routines={routines}
              onAddRoutine={() => setIsAdding(true)}
              onOpenRoutine={setOpenRoutineId}
            />
          ) : (
            <SectionPage
              sections={sections}
              onAddSection={() => setIsAdding(true)}
              onOpenSection={setOpenSectionId}
            />
          )}
        </div>

        {runningTask !== null && (
          <TaskRunningFooter
            task={runningTask}
            nextTaskTitle={nextTask?.title ?? null}
            onFinish={() => requestFinishTask(runningTask.id)}
            onFinishAndStartNext={() => {
              if (nextTask === null) return;
              finishAndStartNext(
                runningTask.id,
                nextTask.id,
                runningTask.routineId === null ? null : false,
              );
            }}
            onSelect={() => setView("task")}
          />
        )}
      </div>

      {isAdding && view === "task" && (
        <TaskAddDialog
          sections={sections}
          dailySections={dailySections}
          onCreateRoutine={addRoutine}
          onSubmit={addTask}
          onClose={() => setIsAdding(false)}
        />
      )}

      {isAdding && view === "routine" && (
        <RoutineDialog onSave={addRoutine} onClose={() => setIsAdding(false)} />
      )}

      {isAdding && view === "section" && (
        <SectionEditDialog
          onSave={addSection}
          onClose={() => setIsAdding(false)}
        />
      )}

      {convertingTask !== undefined && (
        <RoutineDialog
          title="ルーチン化"
          initialName={convertingTask.title}
          initialEstimatedMinutes={convertingTask.estimatedMinutes}
          onSave={(input) => convertTaskToRoutine(convertingTask.id, input)}
          onClose={() => setConvertingTaskId(null)}
        />
      )}

      {openRoutine !== undefined && (
        <RoutineDialog
          routine={openRoutine}
          // 名前変更が未来のタスクに波及するため、更新後にタスクを取り直す
          onSave={(changes) =>
            updateRoutine(openRoutine.id, changes).then(refetchTasks)
          }
          onDelete={() => deleteRoutine(openRoutine.id)}
          onClose={() => setOpenRoutineId(null)}
        />
      )}

      {openSection !== undefined && (
        <SectionEditDialog
          section={openSection}
          onSave={(changes) => updateSection(openSection.id, changes)}
          onDelete={() => deleteSection(openSection.id)}
          onClose={() => setOpenSectionId(null)}
        />
      )}
    </div>
  );
}

export default App;
