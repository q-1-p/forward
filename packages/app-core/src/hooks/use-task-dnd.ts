import type {
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  Modifier,
} from "@dnd-kit/core";
import type { Task } from "@task/domain";
import { useState } from "react";

// 掴んだ行の直下（または直上）1行だけをずらすための状態。他の行は静止させる（ADR-0003）
export type TaskDragShift = {
  overId: Task["id"];
  direction: "up" | "down";
} | null;

// 並び替えは縦方向だけ。横に動かしても位置は変えない
export const restrictToVerticalAxis: Modifier = ({ transform }) => ({
  ...transform,
  x: 0,
});

// 空のセクションへも落とせるよう、セクション自体もドロップ先にしている。
// タスクのidと区別するための接頭辞
const SECTION_PREFIX = "section:";

export const dropTargetIdOf = (dailySectionId: Task["dailySectionId"]) =>
  `${SECTION_PREFIX}${dailySectionId}`;

const sectionTasksOf = (
  tasks: readonly Task[],
  dailySectionId: Task["dailySectionId"],
) =>
  tasks
    .filter((t) => t.dailySectionId === dailySectionId)
    .sort((a, b) => a.order - b.order);

// 掴んだ行が重なっている行の上下どちらから来たか。行以外に重なっているときはnull
const shiftOf = ({ active, over }: DragOverEvent): TaskDragShift => {
  const overId = over?.id;
  if (
    over === null ||
    overId === undefined ||
    typeof overId !== "string" ||
    overId.startsWith(SECTION_PREFIX) ||
    overId === active.id
  ) {
    return null;
  }
  const activeTop = active.rect.current.translated?.top ?? 0;
  return {
    overId: overId as Task["id"],
    direction: activeTop > over.rect.top ? "down" : "up",
  };
};

type DropTarget = {
  toDailySectionId: Task["dailySectionId"];
  toIndex: number;
};

// 落とした先の移動位置。移動にならない場合はnull
const dropTargetOf = (
  tasks: readonly Task[],
  { active, over }: DragEndEvent,
  shift: TaskDragShift,
): DropTarget | null => {
  if (over === null) return null;

  const movingTask = tasks.find((t) => t.id === active.id);
  if (movingTask === undefined) return null;

  // 行以外（セクション）へ落としたときは、そのセクションの末尾へ
  const overId = String(over.id);
  const othersIn = (dailySectionId: Task["dailySectionId"]) =>
    sectionTasksOf(tasks, dailySectionId).filter((t) => t.id !== movingTask.id);
  if (overId.startsWith(SECTION_PREFIX)) {
    const toDailySectionId = overId.slice(
      SECTION_PREFIX.length,
    ) as Task["dailySectionId"];
    return { toDailySectionId, toIndex: othersIn(toDailySectionId).length };
  }

  const overTask = tasks.find((t) => t.id === over.id);
  if (overTask === undefined || shift === null) return null;

  const hoveredIndex = othersIn(overTask.dailySectionId).findIndex(
    (t) => t.id === overTask.id,
  );
  return {
    toDailySectionId: overTask.dailySectionId,
    toIndex: shift.direction === "down" ? hoveredIndex : hoveredIndex + 1,
  };
};

// セクションを跨ぐタスクのD&D並び替え。
// センサーの起動条件は端末ごとに違うため、呼び出し側で用意してDndContextへ渡す
export function useTaskDnd({
  tasks,
  onMoveTask,
}: {
  tasks: readonly Task[];
  onMoveTask: (
    taskId: Task["id"],
    toDailySectionId: Task["dailySectionId"],
    toIndex: number,
  ) => void;
}) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [shift, setShift] = useState<TaskDragShift>(null);

  const reset = () => {
    setActiveTask(null);
    setShift(null);
  };

  return {
    activeTask,
    shift,
    tasksOf: (dailySectionId: Task["dailySectionId"]) =>
      sectionTasksOf(tasks, dailySectionId),
    // sensorsだけは呼び出し側で足す
    dndContextProps: {
      modifiers: [restrictToVerticalAxis],
      autoScroll: { threshold: { x: 0, y: 0.2 } },
      onDragStart: (event: DragStartEvent) => {
        setActiveTask(tasks.find((t) => t.id === event.active.id) ?? null);
      },
      onDragOver: (event: DragOverEvent) => setShift(shiftOf(event)),
      onDragEnd: (event: DragEndEvent) => {
        const target = dropTargetOf(tasks, event, shift);
        reset();
        if (target !== null) {
          onMoveTask(
            event.active.id as Task["id"],
            target.toDailySectionId,
            target.toIndex,
          );
        }
      },
      onDragCancel: reset,
    },
  };
}
