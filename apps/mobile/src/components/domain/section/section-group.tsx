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
  onRestartTask,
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
  onRestartTask: (taskId: Task["id"]) => void;
  onOpenTask: (taskId: Task["id"]) => void;
}) {
  const { setNodeRef } = useDroppable({ id: `section:${dailySectionId}` });

  return (
    <section className="section-group">
      <h2 className="section-group__title">
        {section.name} {section.time}
      </h2>
      <div className="section-group__tasks" ref={setNodeRef}>
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            actualMinutes={actualMinutesOf(task)}
            isDragging={task.id === activeTaskId}
            shiftDirection={shift?.overId === task.id ? shift.direction : null}
            onStart={() => onStartTask(task.id)}
            onFinish={() => onFinishTask(task.id)}
            onRestart={() => onRestartTask(task.id)}
            onOpenDetail={() => onOpenTask(task.id)}
          />
        ))}
      </div>
    </section>
  );
}
