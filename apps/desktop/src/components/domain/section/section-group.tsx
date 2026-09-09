import { useDroppable } from "@dnd-kit/core";
import { dropTargetIdOf, type TaskDragShift } from "@task/app-core";
import type { DailySection, Section, Task } from "@task/domain";
import { TaskRow } from "../task/task-row";

export function SectionGroup({
  section,
  dailySectionId,
  date,
  tasks,
  actualMinutesOf,
  previousFinishedAtOf,
  activeTaskId,
  shift,
  onStartTask,
  onFinishTask,
  onRestartTask,
  onChangeTaskTitle,
  onChangeTaskEstimate,
  onChangeTaskTime,
  onChangeTaskDate,
  onToggleTaskIrregular,
  onConvertTaskToRoutine,
  onDeleteTask,
}: {
  section: Section;
  dailySectionId: DailySection["id"];
  // 一覧が表示している日付。行メニューの日付変更に渡す
  date: string;
  tasks: readonly Task[];
  actualMinutesOf: (task: Task) => number | null;
  // セクションを跨いで探すため、判定は一覧全体を持つ側から渡してもらう
  previousFinishedAtOf: (task: Task) => string | null;
  activeTaskId: Task["id"] | null;
  shift: TaskDragShift;
  onStartTask: (taskId: Task["id"]) => void;
  onFinishTask: (taskId: Task["id"]) => void;
  onRestartTask: (taskId: Task["id"]) => void;
  onChangeTaskTitle: (taskId: Task["id"], title: string) => void;
  onChangeTaskEstimate: (taskId: Task["id"], minutes: number) => void;
  onChangeTaskTime: (
    taskId: Task["id"],
    field: "startedAt" | "finishedAt",
    time: string,
  ) => void;
  onChangeTaskDate: (taskId: Task["id"], date: string) => void;
  onToggleTaskIrregular: (taskId: Task["id"], isIrregular: boolean) => void;
  onConvertTaskToRoutine: (taskId: Task["id"]) => void;
  onDeleteTask: (taskId: Task["id"]) => void;
}) {
  const { setNodeRef } = useDroppable({ id: dropTargetIdOf(dailySectionId) });

  const estimatedTotal = tasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);

  return (
    <section className="section-group">
      <div className="section-group__header">
        <h2 className="section-group__title">{section.name}</h2>
        <span className="section-group__time">{section.time}〜</span>
        <span className="section-group__total">
          {tasks.length}件 / 見積{estimatedTotal}分
        </span>
      </div>

      <div className="section-group__table">
        <div className="section-group__head">
          <span />
          <span>タスク</span>
          <span>開始</span>
          <span>終了</span>
          <span>見積(分)</span>
          <span>実績(分)</span>
        </div>

        <div className="section-group__tasks" ref={setNodeRef}>
          {tasks.length === 0 ? (
            <p className="section-group__empty">タスクがありません</p>
          ) : (
            tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                date={date}
                actualMinutes={actualMinutesOf(task)}
                previousFinishedAt={previousFinishedAtOf(task)}
                isDragging={task.id === activeTaskId}
                shiftDirection={
                  shift?.overId === task.id ? shift.direction : null
                }
                onStart={() => onStartTask(task.id)}
                onFinish={() => onFinishTask(task.id)}
                onRestart={() => onRestartTask(task.id)}
                onChangeTitle={(title) => onChangeTaskTitle(task.id, title)}
                onChangeEstimate={(minutes) =>
                  onChangeTaskEstimate(task.id, minutes)
                }
                onChangeTime={(field, time) =>
                  onChangeTaskTime(task.id, field, time)
                }
                onChangeDate={(newDate) => onChangeTaskDate(task.id, newDate)}
                onToggleIrregular={(isIrregular) =>
                  onToggleTaskIrregular(task.id, isIrregular)
                }
                onConvertToRoutine={() => onConvertTaskToRoutine(task.id)}
                onDelete={() => onDeleteTask(task.id)}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}
