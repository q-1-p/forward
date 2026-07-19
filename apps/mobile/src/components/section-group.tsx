import type { Section, Task } from "@task/domain";
import { TaskRow } from "./task-row";

export function SectionGroup({
  section,
  tasks,
  actualMinutesOf,
  onStartTask,
  onFinishTask,
  onOpenTask,
}: {
  section: Section;
  tasks: readonly Task[];
  actualMinutesOf: (task: Task) => number | null;
  onStartTask: (taskId: Task["id"]) => void;
  onFinishTask: (taskId: Task["id"]) => void;
  onOpenTask: (taskId: Task["id"]) => void;
}) {
  return (
    <section className="section-group">
      <h2 className="section-group__title">{section.name}</h2>
      <div className="section-group__tasks">
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            actualMinutes={actualMinutesOf(task)}
            onStart={() => onStartTask(task.id)}
            onFinish={() => onFinishTask(task.id)}
            onOpenDetail={() => onOpenTask(task.id)}
          />
        ))}
      </div>
    </section>
  );
}
