import type { Task } from "@task/domain";
import { formatMinutes, formatTime } from "../lib/format";
import { statusOf } from "../lib/task-status";
import { TaskStatusIcon } from "./task-status-icon";

export function TaskRow({
  task,
  actualMinutes,
  onStart,
  onFinish,
  onOpenDetail,
}: {
  task: Task;
  actualMinutes: number | null;
  onStart: () => void;
  onFinish: () => void;
  onOpenDetail: () => void;
}) {
  const status = statusOf(task);

  const handleStatusClick = () => {
    if (status === "todo") onStart();
    if (status === "doing") onFinish();
  };

  return (
    <div className={`task-row task-row--${status}`}>
      <button
        type="button"
        className="task-row__status"
        onClick={handleStatusClick}
        disabled={status === "done"}
        aria-label={
          status === "todo" ? "開始" : status === "doing" ? "完了" : "完了済み"
        }
      >
        <TaskStatusIcon status={status} />
      </button>
      <button type="button" className="task-row__body" onClick={onOpenDetail}>
        {task.title !== "" && <p className="task-row__title">{task.title}</p>}
        <div className="task-row__meta">
          <span>
            {formatTime(task.startedAt)}→{formatTime(task.finishedAt)}
          </span>
          <span>見積{formatMinutes(task.estimatedMinutes)}</span>
          <span>実績{formatMinutes(actualMinutes)}</span>
        </div>
      </button>
    </div>
  );
}
