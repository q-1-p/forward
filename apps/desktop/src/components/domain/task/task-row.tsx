import { useDraggable, useDroppable } from "@dnd-kit/core";
import { statusOf, toTimeInputValue } from "@task/app-core";
import type { Task } from "@task/domain";
import { useEffect, useState } from "react";
import { TaskStatusIcon } from "./task-status-icon";

function GripIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        d="M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

// 見積・実績の列は分だけを出す（列見出しに単位を書いてあるため）
const minutesText = (minutes: number | null) =>
  minutes === null ? "--" : String(Math.round(minutes));

// 行の中でそのまま編集できる時刻セル。確定はフォーカスを外したときだけ
function TimeCell({
  iso,
  label,
  min,
  max,
  disabled = false,
  onCommit,
}: {
  iso: string | null;
  label: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  onCommit: (time: string) => void;
}) {
  const current = toTimeInputValue(iso);
  const [draft, setDraft] = useState(current);

  // ドラッグ並べ替えやサーバ同期で値が変わったら追従する
  useEffect(() => setDraft(current), [current]);

  return (
    <input
      type="time"
      className="task-row__time"
      aria-label={label}
      value={draft}
      min={min}
      max={max}
      disabled={disabled}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") setDraft(current);
      }}
      onBlur={(event) => {
        if (draft === current) return;
        // 開始と終了が逆転する値（min/max違反）は書き戻さず元に戻す
        if (!event.currentTarget.checkValidity()) {
          setDraft(current);
          return;
        }
        onCommit(draft);
      }}
    />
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
  onChangeTime,
  onOpenDetail,
}: {
  task: Task;
  actualMinutes: number | null;
  isDragging?: boolean;
  shiftDirection?: "up" | "down" | null;
  overlay?: boolean;
  onStart: () => void;
  onFinish: () => void;
  onChangeTime: (field: "startedAt" | "finishedAt", time: string) => void;
  onOpenDetail: () => void;
}) {
  const status = statusOf(task);
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
  } = useDraggable({ id: task.id });
  const { setNodeRef: setDropRef } = useDroppable({
    id: task.id,
    disabled: isDragging,
  });

  const handleStatusClick = () => {
    if (status === "todo") onStart();
    if (status === "doing") onFinish();
  };

  // 行のどこを掴んでも並び替えられる。ただしボタンと時刻入力は本来の操作を優先し、
  // グリップは自前で listeners を持つので除外しても掴める
  const rowListeners =
    overlay || listeners === undefined
      ? {}
      : {
          ...listeners,
          onMouseDown: (event: React.MouseEvent) => {
            if ((event.target as HTMLElement).closest("button, input") !== null)
              return;
            listeners.onMouseDown?.(event);
          },
        };

  const startedAtTime = toTimeInputValue(task.startedAt);
  const finishedAtTime = toTimeInputValue(task.finishedAt);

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
      {...rowListeners}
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

      <span className="task-row__title">
        {task.title === "" ? "(名称未設定)" : task.title}
        {task.isIrregular === true && (
          <span className="task-row__badge">イレギュラー</span>
        )}
      </span>

      <TimeCell
        iso={task.startedAt}
        label="開始時刻"
        max={finishedAtTime === "" ? undefined : finishedAtTime}
        onCommit={(time) => onChangeTime("startedAt", time)}
      />
      <TimeCell
        iso={task.finishedAt}
        label="終了時刻"
        min={startedAtTime === "" ? undefined : startedAtTime}
        disabled={startedAtTime === ""}
        onCommit={(time) => onChangeTime("finishedAt", time)}
      />
      <span className="task-row__cell">
        {minutesText(task.estimatedMinutes)}
      </span>
      <span className="task-row__cell">{minutesText(actualMinutes)}</span>

      <button
        type="button"
        className="task-row__detail"
        onClick={onOpenDetail}
        aria-label="タスクの詳細"
      >
        ⋯
      </button>

      <button
        type="button"
        className="task-row__grip"
        aria-label="ドラッグして並び替え"
        {...(overlay ? {} : attributes)}
        {...(overlay ? {} : listeners)}
      >
        <GripIcon />
      </button>
    </div>
  );
}
