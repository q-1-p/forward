import { Task } from "@task/domain";
import { SectionGroup } from "../components/section-group";
import { formatDateLabel, formatTime } from "../lib/format";
import { estimatedFinishAt } from "../lib/schedule";
import { dailySections, sections } from "../mock-data";
import "./today-page.css";

export function TodayPage({
  tasks,
  onStartTask,
  onFinishTask,
  onOpenTask,
}: {
  tasks: readonly Task[];
  onStartTask: (taskId: Task["id"]) => void;
  onFinishTask: (taskId: Task["id"]) => void;
  onOpenTask: (taskId: Task["id"]) => void;
}) {
  return (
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

        const sectionTasks = tasks
          .filter((t) => t.dailySectionId === dailySection.id)
          .slice()
          .sort((a, b) => a.order - b.order);

        return (
          <SectionGroup
            key={dailySection.id}
            section={section}
            tasks={sectionTasks}
            actualMinutesOf={Task.actualMinutes}
            onStartTask={onStartTask}
            onFinishTask={onFinishTask}
            onOpenTask={onOpenTask}
          />
        );
      })}
    </main>
  );
}
