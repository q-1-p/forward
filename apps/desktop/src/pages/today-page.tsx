import {
  DndContext,
  DragOverlay,
  MouseSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  addDays,
  estimatedFinishAt,
  formatDateLabel,
  formatTime,
  parseDateString,
  previousFinishedAtOf,
  restrictToVerticalAxis,
  todayString,
  useTaskDnd,
} from "@task/app-core";
import { type DailySection, type Section, Task } from "@task/domain";
import { SectionGroup } from "../components/domain/section/section-group";
import { TaskRow } from "../components/domain/task/task-row";
import "./today-page.css";

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d={direction === "left" ? "M14 6l-6 6 6 6" : "M10 6l6 6-6 6"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TodayPage({
  date,
  onChangeDate,
  sections,
  dailySections,
  tasks,
  onAddTask,
  onStartTask,
  onFinishTask,
  onRestartTask,
  onChangeTaskTitle,
  onChangeTaskEstimate,
  onChangeTaskTime,
  onChangeTaskDate,
  onToggleTaskIrregular,
  onConvertTaskToRoutine,
  onDeleteTask,
  onMoveTask,
}: {
  date: string;
  onChangeDate: (date: string) => void;
  sections: readonly Section[];
  dailySections: readonly DailySection[];
  tasks: readonly Task[];
  onAddTask: () => void;
  onStartTask: (taskId: Task["id"]) => void;
  onFinishTask: (taskId: Task["id"]) => void;
  onRestartTask: (taskId: Task["id"]) => void;
  onChangeTaskTitle: (taskId: Task["id"], title: string) => void;
  onChangeTaskEstimate: (taskId: Task["id"], minutes: number) => void;
  onChangeTaskTime: (
    taskId: Task["id"],
    field: "startedAt" | "finishedAt",
    time: string,
  ) => void;
  onChangeTaskDate: (taskId: Task["id"], date: string) => void;
  onToggleTaskIrregular: (taskId: Task["id"], isIrregular: boolean) => void;
  onConvertTaskToRoutine: (taskId: Task["id"]) => void;
  onDeleteTask: (taskId: Task["id"]) => void;
  onMoveTask: (
    taskId: Task["id"],
    toDailySectionId: Task["dailySectionId"],
    toIndex: number,
  ) => void;
}) {
  const { activeTask, shift, tasksOf, dndContextProps } = useTaskDnd({
    tasks,
    onMoveTask,
  });

  // マウス操作前提なので、少し動かしてからドラッグ開始（クリックとの誤判定を防ぐ）
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
  );

  return (
    <DndContext sensors={sensors} {...dndContextProps}>
      <main className="today-page">
        <header className="page-header">
          <div className="today-page__date-nav">
            <button
              type="button"
              className="today-page__date-button"
              aria-label="前日"
              onClick={() => onChangeDate(addDays(date, -1))}
            >
              <ChevronIcon direction="left" />
            </button>
            <input
              className="today-page__date-input"
              type="date"
              value={date}
              aria-label="日付を選択"
              onChange={(event) => {
                if (event.target.value !== "") onChangeDate(event.target.value);
              }}
            />
            <button
              type="button"
              className="today-page__date-button"
              aria-label="翌日"
              onClick={() => onChangeDate(addDays(date, 1))}
            >
              <ChevronIcon direction="right" />
            </button>
          </div>

          <p className="page-header__title">
            {formatDateLabel(parseDateString(date))}
          </p>

          {date !== todayString() && (
            <button
              type="button"
              className="page-header__button"
              onClick={() => onChangeDate(todayString())}
            >
              今日
            </button>
          )}

          <span className="page-header__spacer" />

          <p className="today-page__finish">
            終了予定{" "}
            {formatTime(estimatedFinishAt(tasks, new Date()).toISOString())}
          </p>

          <button
            type="button"
            className="page-header__button page-header__button--primary"
            onClick={onAddTask}
          >
            タスクを追加
          </button>
        </header>

        <div className="today-page__sections">
          {dailySections.map((dailySection) => {
            const section = sections.find(
              (s) => s.id === dailySection.sectionId,
            );
            if (section === undefined) return null;

            return (
              <SectionGroup
                key={dailySection.id}
                section={section}
                dailySectionId={dailySection.id}
                date={date}
                tasks={tasksOf(dailySection.id)}
                actualMinutesOf={Task.actualMinutes}
                previousFinishedAtOf={(task) =>
                  previousFinishedAtOf(tasks, task)
                }
                activeTaskId={activeTask?.id ?? null}
                shift={shift}
                onStartTask={onStartTask}
                onFinishTask={onFinishTask}
                onRestartTask={onRestartTask}
                onChangeTaskTitle={onChangeTaskTitle}
                onChangeTaskEstimate={onChangeTaskEstimate}
                onChangeTaskTime={onChangeTaskTime}
                onChangeTaskDate={onChangeTaskDate}
                onToggleTaskIrregular={onToggleTaskIrregular}
                onConvertTaskToRoutine={onConvertTaskToRoutine}
                onDeleteTask={onDeleteTask}
              />
            );
          })}
        </div>
      </main>

      <DragOverlay modifiers={[restrictToVerticalAxis]}>
        {activeTask !== null && (
          <TaskRow
            task={activeTask}
            date={date}
            actualMinutes={Task.actualMinutes(activeTask)}
            overlay
            onStart={() => {}}
            onFinish={() => {}}
            onRestart={() => {}}
            onChangeTitle={() => {}}
            onChangeEstimate={() => {}}
            onChangeTime={() => {}}
            onChangeDate={() => {}}
            onToggleIrregular={() => {}}
            onConvertToRoutine={() => {}}
            onDelete={() => {}}
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}
