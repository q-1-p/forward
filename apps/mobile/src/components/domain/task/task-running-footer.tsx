import { elapsedSecondsOf, formatDuration, useNow } from "@task/app-core";
import type { Task } from "@task/domain";
import "./task-running-footer.css";

function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor" />
    </svg>
  );
}

function SkipIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M6 5v14l10-7z" fill="currentColor" />
      <rect x="17" y="5" width="2.5" height="14" fill="currentColor" />
    </svg>
  );
}

export function TaskRunningFooter({
  task,
  hasNextTask,
  onFinish,
  onFinishAndStartNext,
  onOpenDetail,
}: {
  task: Task;
  hasNextTask: boolean;
  onFinish: () => void;
  onFinishAndStartNext: () => void;
  onOpenDetail: () => void;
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
      <div className="task-running__top">
        <button
          type="button"
          className="task-running__title"
          onClick={onOpenDetail}
        >
          {task.title === "" ? "（無題）" : task.title}
        </button>
        <button
          type="button"
          className="task-running__button"
          aria-label="完了"
          onClick={onFinish}
        >
          <StopIcon />
        </button>
        <button
          type="button"
          className="task-running__button"
          aria-label="完了して次のタスクを開始"
          disabled={!hasNextTask}
          onClick={onFinishAndStartNext}
        >
          <SkipIcon />
        </button>
      </div>

      <div className="task-running__bar">
        <div
          className="task-running__bar-fill"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      <div className="task-running__times">
        <span>{formatDuration(elapsedSeconds)}</span>
        <span className="task-running__remaining">
          {isOvertime ? "+" : "-"}
          {formatDuration(remainingSeconds)}
        </span>
      </div>
    </section>
  );
}
