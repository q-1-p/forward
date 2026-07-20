import {
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  type Modifier,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { type DailySection, type Section, Task } from "@task/domain";
import { useState } from "react";
import { SectionGroup } from "../components/domain/section/section-group";
import { TaskRow } from "../components/domain/task/task-row";
import { formatDateLabel, formatTime } from "../lib/format";
import { estimatedFinishAt } from "../lib/schedule";
import "./today-page.css";

type DragShift = { overId: Task["id"]; direction: "up" | "down" } | null;

export function TodayPage({
  sections,
  dailySections,
  tasks,
  onStartTask,
  onFinishTask,
  onOpenTask,
  onMoveTask,
}: {
  sections: readonly Section[];
  dailySections: readonly DailySection[];
  tasks: readonly Task[];
  onStartTask: (taskId: Task["id"]) => void;
  onFinishTask: (taskId: Task["id"]) => void;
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

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { delay: 100, tolerance: 8 },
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
          <p className="today-page__date">{formatDateLabel(new Date())}</p>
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
            onOpenDetail={() => {}}
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}
