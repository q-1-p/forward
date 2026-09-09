import { useDraggable, useDroppable } from "@dnd-kit/core";
import { statusOf, toTimeInputValue } from "@task/app-core";
import type { Task } from "@task/domain";
import { useEffect, useRef, useState } from "react";
import { TaskStatusIcon } from "./task-status-icon";

// 実績の列は分だけを出す（列見出しに単位を書いてあるため）
const minutesText = (minutes: number | null) =>
  minutes === null ? "--" : String(Math.round(minutes));

// 行の中でそのまま編集できるセル。確定はフォーカスを外したときだけ
function InlineCell({
  type,
  value,
  label,
  className,
  placeholder,
  min,
  max,
  disabled = false,
  focusOnMount = false,
  onCommit,
  onEnd,
}: {
  type: "text" | "time" | "number";
  value: string;
  label: string;
  className: string;
  placeholder?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  focusOnMount?: boolean;
  onCommit: (value: string) => void;
  onEnd?: () => void;
}) {
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  // ドラッグ並べ替えやサーバ同期で値が変わったら追従する
  useEffect(() => setDraft(value), [value]);

  // 全選択はマウント時の一度だけ。毎レンダーで呼ぶと入力のたびに選択し直され、
  // 変換中の文字（IME）や打った文字が上書きされる
  useEffect(() => {
    if (focusOnMount) inputRef.current?.select();
  }, [focusOnMount]);

  return (
    <input
      ref={inputRef}
      type={type}
      className={className}
      aria-label={label}
      value={draft}
      placeholder={placeholder}
      // 実績時刻は秒まで入力・表示する
      step={type === "time" ? 1 : undefined}
      min={min}
      max={max}
      disabled={disabled}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") {
          setDraft(value);
          onEnd?.();
        }
      }}
      onBlur={(event) => {
        onEnd?.();
        if (draft === value) return;
        // 開始と終了の逆転や負の見積（min/max違反）は書き戻さず元に戻す
        if (!event.currentTarget.checkValidity()) {
          setDraft(value);
          return;
        }
        onCommit(draft);
      }}
    />
  );
}

export function TaskRow({
  task,
  date,
  actualMinutes,
  previousFinishedAt = null,
  isDragging = false,
  shiftDirection = null,
  overlay = false,
  onStart,
  onFinish,
  onRestart,
  onChangeTitle,
  onChangeEstimate,
  onChangeTime,
  onChangeDate,
  onToggleIrregular,
  onConvertToRoutine,
  onDelete,
}: {
  task: Task;
  // タスクが載っている日付（"YYYY-MM-DD"）。一覧は1日分なので画面から受け取る
  date: string;
  actualMinutes: number | null;
  // 直前に終わったタスクの終了時刻（ISO 8601）。開始時刻に流し込むために使う
  previousFinishedAt?: string | null;
  isDragging?: boolean;
  shiftDirection?: "up" | "down" | null;
  overlay?: boolean;
  onStart: () => void;
  onFinish: () => void;
  onRestart: () => void;
  onChangeTitle: (title: string) => void;
  onChangeEstimate: (minutes: number) => void;
  onChangeTime: (field: "startedAt" | "finishedAt", time: string) => void;
  onChangeDate: (date: string) => void;
  onToggleIrregular: (isIrregular: boolean) => void;
  onConvertToRoutine: () => void;
  onDelete: () => void;
}) {
  const status = statusOf(task);
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const pressedAt = useRef<{ x: number; y: number } | null>(null);
  const { listeners, setNodeRef: setDragRef } = useDraggable({ id: task.id });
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

  // 行のどこを掴んでも並び替えられる。ただしボタンと入力欄は本来の操作を優先する。
  // クリックはタイトル編集、右クリックは行メニュー（削除・ルーチン化など）
  const rowProps = overlay
    ? {}
    : {
        ...listeners,
        onMouseDown: (event: React.MouseEvent) => {
          pressedAt.current = { x: event.clientX, y: event.clientY };
          if ((event.target as HTMLElement).closest("button, input") !== null)
            return;
          listeners?.onMouseDown?.(event);
        },
        onClick: (event: React.MouseEvent) => {
          // 並び替えのドラッグを終えた直後は編集に入らない
          const from = pressedAt.current;
          if (
            from !== null &&
            Math.abs(event.clientX - from.x) +
              Math.abs(event.clientY - from.y) >
              4
          )
            return;
          if (
            (event.target as HTMLElement).closest(".task-row__title") !== null
          )
            setIsEditingTitle(true);
        },
        onContextMenu: (event: React.MouseEvent) => {
          event.preventDefault();
          setMenuAt({ x: event.clientX, y: event.clientY });
        },
      };

  const startedAtTime = toTimeInputValue(task.startedAt, true);
  const finishedAtTime = toTimeInputValue(task.finishedAt, true);

  const className = [
    "task-row",
    `task-row--${status}`,
    isDragging && "task-row--dragging",
    shiftDirection !== null && `task-row--shift-${shiftDirection}`,
    overlay && "task-row--overlay",
  ]
    .filter(Boolean)
    .join(" ");

  const canMarkIrregular = task.routineId !== null && task.finishedAt !== null;

  const handleDelete = () => {
    setMenuAt(null);
    if (!window.confirm("このタスクを削除しますか？")) return;
    onDelete();
  };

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
      {...rowProps}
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

      {/* タイトルはクリックしたときだけ入力欄にする（行のドラッグを潰さないため） */}
      <span className="task-row__title">
        {isEditingTitle ? (
          <InlineCell
            type="text"
            value={task.title}
            label="タスク名"
            className="task-row__input task-row__input--title"
            placeholder="(名称未設定)"
            focusOnMount
            onCommit={(title) => onChangeTitle(title.trim())}
            onEnd={() => setIsEditingTitle(false)}
          />
        ) : (
          <span className="task-row__title-text">
            {task.title === "" ? "(名称未設定)" : task.title}
          </span>
        )}
        {task.isIrregular === true && (
          <span className="task-row__badge">イレギュラー</span>
        )}
      </span>

      <InlineCell
        type="time"
        value={startedAtTime}
        label="開始時刻"
        className="task-row__input task-row__input--num"
        max={finishedAtTime === "" ? undefined : finishedAtTime}
        onCommit={(time) => onChangeTime("startedAt", time)}
      />
      <InlineCell
        type="time"
        value={finishedAtTime}
        label="終了時刻"
        className="task-row__input task-row__input--num"
        min={startedAtTime === "" ? undefined : startedAtTime}
        disabled={startedAtTime === ""}
        onCommit={(time) => onChangeTime("finishedAt", time)}
      />
      <InlineCell
        type="number"
        value={String(task.estimatedMinutes)}
        label="見積(分)"
        className="task-row__input task-row__input--num"
        min="0"
        onCommit={(minutes) => onChangeEstimate(Number(minutes) || 0)}
      />
      <span className="task-row__cell">{minutesText(actualMinutes)}</span>

      {menuAt !== null && (
        <>
          {/* 外側のどこを押しても閉じる。document へのリスナ登録を省くため */}
          <button
            type="button"
            className="task-row__menu-backdrop"
            aria-label="メニューを閉じる"
            onMouseDown={() => setMenuAt(null)}
            onContextMenu={(event) => {
              event.preventDefault();
              setMenuAt(null);
            }}
          />
          <div
            className="task-row__menu"
            style={{ left: menuAt.x, top: menuAt.y }}
          >
            {/* 別の日へ送る。実績時刻は時刻を保ったままその日付へ付け替える */}
            <label className="task-row__menu-item task-row__menu-item--date">
              <span>日付</span>
              <input
                type="date"
                value={date}
                aria-label="日付"
                onChange={(event) => {
                  if (event.target.value === "") return;
                  onChangeDate(event.target.value);
                  setMenuAt(null);
                }}
              />
            </label>
            {/* 記録の切れ目を埋める用。前のタスクが終わった時刻をそのまま入れる */}
            {previousFinishedAt !== null && (
              <button
                type="button"
                className="task-row__menu-item"
                onClick={() => {
                  onChangeTime(
                    "startedAt",
                    toTimeInputValue(previousFinishedAt, true),
                  );
                  setMenuAt(null);
                }}
              >
                開始時間を前タスクの終了に合わせる
              </button>
            )}
            {canMarkIrregular && (
              <button
                type="button"
                className="task-row__menu-item"
                onClick={() => {
                  onToggleIrregular(task.isIrregular !== true);
                  setMenuAt(null);
                }}
              >
                {task.isIrregular === true
                  ? "イレギュラーを解除"
                  : "イレギュラーとして記録"}
              </button>
            )}
            {task.routineId === null && (
              <button
                type="button"
                className="task-row__menu-item"
                onClick={() => {
                  onConvertToRoutine();
                  setMenuAt(null);
                }}
              >
                ルーチン化
              </button>
            )}
            <button
              type="button"
              className="task-row__menu-item task-row__menu-item--danger"
              onClick={handleDelete}
            >
              削除
            </button>
          </div>
        </>
      )}
    </div>
  );
}
