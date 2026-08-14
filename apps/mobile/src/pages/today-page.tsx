import {
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  type Modifier,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  addDays,
  estimatedFinishAt,
  formatDateLabel,
  formatTime,
  parseDateString,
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
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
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

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect
        x="4"
        y="6"
        width="16"
        height="14"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M4 10h16M8 4v4M16 4v4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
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
  onStartTask,
  onFinishTask,
  onRestartTask,
  onOpenTask,
  onMoveTask,
}: {
  date: string;
  onChangeDate: (date: string) => void;
  sections: readonly Section[];
  dailySections: readonly DailySection[];
  tasks: readonly Task[];
  onStartTask: (taskId: Task["id"]) => void;
  onFinishTask: (taskId: Task["id"]) => void;
  onRestartTask: (taskId: Task["id"]) => void;
  onOpenTask: (taskId: Task["id"]) => void;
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

  // タッチでは長押しで並び替え開始、待機中に指が動いたら中断してブラウザの
  // 縦スクロールに委ねる（TouchSensor は起動後の touchmove を preventDefault
  // するため、touch-action: pan-y のままドラッグとスクロールが両立する）。
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    }),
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
        <header className="today-page__header">
          <div className="today-page__date-row">
            <p className="today-page__date">
              {formatDateLabel(parseDateString(date))}
            </p>
            {date !== todayString() && (
              <button
                type="button"
                className="today-page__today"
                onClick={() => onChangeDate(todayString())}
              >
                今日
              </button>
            )}
            <button
              type="button"
              className="today-page__date-nav"
              aria-label="前日"
              onClick={() => onChangeDate(addDays(date, -1))}
            >
              <ChevronIcon direction="left" />
            </button>
            <button
              type="button"
              className="today-page__date-nav"
              aria-label="翌日"
              onClick={() => onChangeDate(addDays(date, 1))}
            >
              <ChevronIcon direction="right" />
            </button>
            <label className="today-page__date-nav today-page__date-picker">
              <CalendarIcon />
              <input
                type="date"
                value={date}
                aria-label="日付を選択"
                onChange={(e) => {
                  if (e.target.value !== "") onChangeDate(e.target.value);
                }}
              />
            </label>
          </div>
          <p className="today-page__finish">
            終了予定{" "}
            {formatTime(estimatedFinishAt(tasks, new Date()).toISOString())}
          </p>
        </header>
        {dailySections.map((dailySection) => {
          const section = sections.find((s) => s.id === dailySection.sectionId);
          if (section === undefined) return null;

          return (
            <SectionGroup
              key={dailySection.id}
              section={section}
              dailySectionId={dailySection.id}
              tasks={tasksOf(dailySection.id)}
              actualMinutesOf={Task.actualMinutes}
              activeTaskId={activeTask?.id ?? null}
              shift={shift}
              onStartTask={onStartTask}
              onFinishTask={onFinishTask}
              onRestartTask={onRestartTask}
              onOpenTask={onOpenTask}
            />
          );
        })}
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
            onOpenDetail={() => {}}
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}
