import { useDraggable, useDroppable } from "@dnd-kit/core";
import { formatMinutes, formatTime, statusOf } from "@task/app-core";
import type { Task } from "@task/domain";
import { TaskStatusIcon } from "./task-status-icon";

export function TaskRow({
  task,
  actualMinutes,
  isDragging = false,
  shiftDirection = null,
  overlay = false,
  onStart,
  onFinish,
  onRestart,
  onOpenDetail,
}: {
  task: Task;
  actualMinutes: number | null;
  isDragging?: boolean;
  shiftDirection?: "up" | "down" | null;
  overlay?: boolean;
  onStart: () => void;
  onFinish: () => void;
  onRestart: () => void;
  onOpenDetail: () => void;
}) {
  const status = statusOf(task);
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
  } = useDraggable({
    id: task.id,
  });
  const { setNodeRef: setDropRef } = useDroppable({
    id: task.id,
    disabled: isDragging,
  });

  const handleStatusClick = () => {
    if (status === "todo") onStart();
    if (status === "doing") onFinish();
    // 完了済みは、同じ内容の新しいタスクを開始する（繰り返しやった記録を残す）
    if (status === "done") onRestart();
  };

  const className = [
    "task-row",
    `task-row--${status}`,
    isDragging && "task-row--dragging",
    shiftDirection !== null && `task-row--shift-${shiftDirection}`,
    overlay && "task-row--overlay",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={
        overlay
          ? undefined
          : (node) => {
              setDragRef(node);
              setDropRef(node);
            }
      }
      className={className}
    >
      <button
        type="button"
        className="task-row__status"
        onClick={handleStatusClick}
        aria-label={
          status === "todo"
            ? "開始"
            : status === "doing"
              ? "完了"
              : "同じ内容でもう一度開始"
        }
      >
        <TaskStatusIcon status={status} />
      </button>
      <button
        type="button"
        className="task-row__body"
        onClick={onOpenDetail}
        onContextMenu={(e) => e.preventDefault()}
        {...(overlay ? {} : attributes)}
        {...(overlay ? {} : listeners)}
      >
        {task.title !== "" && <p className="task-row__title">{task.title}</p>}
        <div className="task-row__meta">
          <span>
            {formatTime(task.startedAt, true)}
            <span className="task-row__time-arrow">→</span>
            {formatTime(task.finishedAt, true)}
          </span>
          <span>見積{formatMinutes(task.estimatedMinutes)}</span>
          <span>実績{formatMinutes(actualMinutes)}</span>
        </div>
      </button>
    </div>
  );
}
