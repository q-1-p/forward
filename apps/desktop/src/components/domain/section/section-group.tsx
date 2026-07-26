import { useDroppable } from "@dnd-kit/core";
import type { DailySection, Section, Task } from "@task/domain";
import { TaskRow } from "../task/task-row";

export function SectionGroup({
  section,
  dailySectionId,
  tasks,
  actualMinutesOf,
  activeTaskId,
  shift,
  onStartTask,
  onFinishTask,
  onChangeTaskTime,
  onOpenTask,
}: {
  section: Section;
  dailySectionId: DailySection["id"];
  tasks: readonly Task[];
  actualMinutesOf: (task: Task) => number | null;
  activeTaskId: Task["id"] | null;
  shift: { overId: Task["id"]; direction: "up" | "down" } | null;
  onStartTask: (taskId: Task["id"]) => void;
  onFinishTask: (taskId: Task["id"]) => void;
  onChangeTaskTime: (
    taskId: Task["id"],
    field: "startedAt" | "finishedAt",
    time: string,
  ) => void;
  onOpenTask: (taskId: Task["id"]) => void;
}) {
  const { setNodeRef } = useDroppable({ id: `section:${dailySectionId}` });

  const estimatedTotal = tasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);

  return (
    <section className="section-group">
      <div className="section-group__header">
        <h2 className="section-group__title">{section.name}</h2>
        <span className="section-group__time">{section.time}〜</span>
        <span className="section-group__total">
          {tasks.length}件 / 見積{estimatedTotal}分
        </span>
      </div>

      <div className="section-group__table">
        <div className="section-group__head">
          <span />
          <span>タスク</span>
          <span>開始</span>
          <span>終了</span>
          <span>見積(分)</span>
          <span>実績(分)</span>
          <span />
          <span />
        </div>

        <div className="section-group__tasks" ref={setNodeRef}>
          {tasks.length === 0 ? (
            <p className="section-group__empty">タスクがありません</p>
          ) : (
            tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                actualMinutes={actualMinutesOf(task)}
                isDragging={task.id === activeTaskId}
                shiftDirection={
                  shift?.overId === task.id ? shift.direction : null
                }
                onStart={() => onStartTask(task.id)}
                onFinish={() => onFinishTask(task.id)}
                onChangeTime={(field, time) =>
                  onChangeTaskTime(task.id, field, time)
                }
                onOpenDetail={() => onOpenTask(task.id)}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}
