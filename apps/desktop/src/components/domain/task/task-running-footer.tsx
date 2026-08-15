import { elapsedSecondsOf, formatDuration, useNow } from "@task/app-core";
import type { Task } from "@task/domain";
import "./task-running-footer.css";

function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor" />
    </svg>
  );
}

function SkipIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M6 5v14l10-7z" fill="currentColor" />
      <rect x="17" y="5" width="2.5" height="14" fill="currentColor" />
    </svg>
  );
}

export function TaskRunningFooter({
  task,
  nextTaskTitle,
  onFinish,
  onFinishAndStartNext,
  onSelect,
}: {
  task: Task;
  nextTaskTitle: string | null;
  onFinish: () => void;
  onFinishAndStartNext: () => void;
  onSelect: () => void;
}) {
  const now = useNow(1000);
  const elapsedSeconds = elapsedSecondsOf(task, now);
  const estimatedSeconds = task.estimatedMinutes * 60;
  const remainingSeconds = estimatedSeconds - elapsedSeconds;
  const isOvertime = remainingSeconds < 0;
  // 見積0分のタスクは開始した時点で使い切っている扱いにする（0除算も避ける）
  const progress =
    estimatedSeconds <= 0 ? 1 : Math.min(1, elapsedSeconds / estimatedSeconds);

  return (
    <section
      className={`task-running${isOvertime ? " task-running--overtime" : ""}`}
      aria-label="実行中のタスク"
    >
      <div className="task-running__row">
        <button
          type="button"
          className="task-running__title"
          onClick={onSelect}
          title="タスク一覧で見る"
        >
          {task.title === "" ? "（無題）" : task.title}
        </button>

        <span className="task-running__time">
          {formatDuration(elapsedSeconds)}
        </span>

        <div className="task-running__bar">
          <div
            className="task-running__bar-fill"
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        <span className="task-running__time task-running__remaining">
          {isOvertime ? "+" : "-"}
          {formatDuration(remainingSeconds)}
        </span>

        <button
          type="button"
          className="task-running__button"
          onClick={onFinish}
          title="完了"
        >
          <StopIcon />
          完了
        </button>

        <button
          type="button"
          className="task-running__button"
          disabled={nextTaskTitle === null}
          onClick={onFinishAndStartNext}
          title={
            nextTaskTitle === null
              ? "次のタスクがない"
              : `完了して「${nextTaskTitle === "" ? "（無題）" : nextTaskTitle}」を開始`
          }
        >
          <SkipIcon />
          次へ
        </button>
      </div>
    </section>
  );
}
