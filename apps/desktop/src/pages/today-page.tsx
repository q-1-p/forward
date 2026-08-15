import {
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  type Modifier,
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
  todayString,
} from "@task/app-core";
import { type DailySection, type Section, Task } from "@task/domain";
import { useState } from "react";
import { SectionGroup } from "../components/domain/section/section-group";
import { TaskRow } from "../components/domain/task/task-row";
import "./today-page.css";

type DragShift = { overId: Task["id"]; direction: "up" | "down" } | null;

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
  onToggleTaskIrregular: (taskId: Task["id"], isIrregular: boolean) => void;
  onConvertTaskToRoutine: (taskId: Task["id"]) => void;
  onDeleteTask: (taskId: Task["id"]) => void;
  onMoveTask: (
    taskId: Task["id"],
    toDailySectionId: Task["dailySectionId"],
    toIndex: number,
  ) => void;
}) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [shift, setShift] = useState<DragShift>(null);

  const restrictToVerticalAxis: Modifier = ({ transform }) => ({
    ...transform,
    x: 0,
  });

  // マウス操作前提なので、少し動かしてからドラッグ開始（クリックとの誤判定を防ぐ）
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
  );

  const tasksOf = (dailySectionId: Task["dailySectionId"]) =>
    tasks
      .filter((t) => t.dailySectionId === dailySectionId)
      .slice()
      .sort((a, b) => a.order - b.order);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveTask(tasks.find((t) => t.id === event.active.id) ?? null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    const overId = over?.id;
    if (
      over === null ||
      overId === undefined ||
      typeof overId !== "string" ||
      overId.startsWith("section:") ||
      overId === active.id
    ) {
      setShift(null);
      return;
    }
    const activeTop = active.rect.current.translated?.top ?? 0;
    const overTop = over.rect.top;
    setShift({
      overId: overId as Task["id"],
      direction: activeTop > overTop ? "down" : "up",
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    const currentShift = shift;
    setActiveTask(null);
    setShift(null);
    if (over === null) return;

    const movingTask = tasks.find((t) => t.id === active.id);
    if (movingTask === undefined) return;

    const overId = String(over.id);
    if (overId.startsWith("section:")) {
      const toDailySectionId = overId.slice(
        "section:".length,
      ) as Task["dailySectionId"];
      const targetTasks = tasksOf(toDailySectionId).filter(
        (t) => t.id !== movingTask.id,
      );
      onMoveTask(movingTask.id, toDailySectionId, targetTasks.length);
      return;
    }

    const overTask = tasks.find((t) => t.id === over.id);
    if (overTask === undefined || currentShift === null) return;

    const targetTasks = tasksOf(overTask.dailySectionId).filter(
      (t) => t.id !== movingTask.id,
    );
    const hoveredIndex = targetTasks.findIndex((t) => t.id === overTask.id);
    const toIndex =
      currentShift.direction === "down" ? hoveredIndex : hoveredIndex + 1;

    onMoveTask(movingTask.id, overTask.dailySectionId, toIndex);
  };

  return (
    <DndContext
      sensors={sensors}
      modifiers={[restrictToVerticalAxis]}
      autoScroll={{ threshold: { x: 0, y: 0.2 } }}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        setActiveTask(null);
        setShift(null);
      }}
    >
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
            actualMinutes={Task.actualMinutes(activeTask)}
            overlay
            onStart={() => {}}
            onFinish={() => {}}
            onRestart={() => {}}
            onChangeTitle={() => {}}
            onChangeEstimate={() => {}}
            onChangeTime={() => {}}
            onToggleIrregular={() => {}}
            onConvertToRoutine={() => {}}
            onDelete={() => {}}
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}
