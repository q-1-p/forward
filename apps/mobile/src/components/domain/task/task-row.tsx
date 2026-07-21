import { useDraggable, useDroppable } from "@dnd-kit/core";
import type { Task } from "@task/domain";
import { formatMinutes, formatTime } from "../../../lib/format";
import { statusOf } from "../../../lib/task-status";
import { TaskStatusIcon } from "./task-status-icon";

function GripIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <circle cx="9" cy="6" r="1.5" fill="currentColor" />
      <circle cx="9" cy="12" r="1.5" fill="currentColor" />
      <circle cx="9" cy="18" r="1.5" fill="currentColor" />
      <circle cx="15" cy="6" r="1.5" fill="currentColor" />
      <circle cx="15" cy="12" r="1.5" fill="currentColor" />
      <circle cx="15" cy="18" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function TaskRow({
  task,
  actualMinutes,
  isDragging = false,
  shiftDirection = null,
  overlay = false,
  onStart,
  onFinish,
  onOpenDetail,
}: {
  task: Task;
  actualMinutes: number | null;
  isDragging?: boolean;
  shiftDirection?: "up" | "down" | null;
  overlay?: boolean;
  onStart: () => void;
  onFinish: () => void;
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
      {!overlay && (
        <button
          type="button"
          className="task-row__handle"
          aria-label="並び替え"
          onContextMenu={(e) => e.preventDefault()}
          {...attributes}
          {...listeners}
        >
          <GripIcon />
        </button>
      )}
    </div>
  );
}
