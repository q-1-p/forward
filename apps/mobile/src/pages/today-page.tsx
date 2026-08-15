import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  addDays,
  estimatedFinishAt,
  formatDateLabel,
  formatTime,
  parseDateString,
  restrictToVerticalAxis,
  todayString,
  useTaskDnd,
} from "@task/app-core";
import { type DailySection, type Section, Task } from "@task/domain";
import { SectionGroup } from "../components/domain/section/section-group";
import { TaskRow } from "../components/domain/task/task-row";
import "./today-page.css";

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d={direction === "left" ? "M14 6l-6 6 6 6" : "M10 6l6 6-6 6"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect
        x="4"
        y="6"
        width="16"
        height="14"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M4 10h16M8 4v4M16 4v4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TodayPage({
  date,
  onChangeDate,
  sections,
  dailySections,
  tasks,
  onStartTask,
  onFinishTask,
  onRestartTask,
  onOpenTask,
  onMoveTask,
}: {
  date: string;
  onChangeDate: (date: string) => void;
  sections: readonly Section[];
  dailySections: readonly DailySection[];
  tasks: readonly Task[];
  onStartTask: (taskId: Task["id"]) => void;
  onFinishTask: (taskId: Task["id"]) => void;
  onRestartTask: (taskId: Task["id"]) => void;
  onOpenTask: (taskId: Task["id"]) => void;
  onMoveTask: (
    taskId: Task["id"],
    toDailySectionId: Task["dailySectionId"],
    toIndex: number,
  ) => void;
}) {
  const { activeTask, shift, tasksOf, dndContextProps } = useTaskDnd({
    tasks,
    onMoveTask,
  });

  // タッチでは長押しで並び替え開始、待機中に指が動いたら中断してブラウザの
  // 縦スクロールに委ねる（TouchSensor は起動後の touchmove を preventDefault
  // するため、touch-action: pan-y のままドラッグとスクロールが両立する）。
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    }),
  );

  return (
    <DndContext sensors={sensors} {...dndContextProps}>
      <main className="today-page">
        <header className="today-page__header">
          <div className="today-page__date-row">
            <p className="today-page__date">
              {formatDateLabel(parseDateString(date))}
            </p>
            {date !== todayString() && (
              <button
                type="button"
                className="today-page__today"
                onClick={() => onChangeDate(todayString())}
              >
                今日
              </button>
            )}
            <button
              type="button"
              className="today-page__date-nav"
              aria-label="前日"
              onClick={() => onChangeDate(addDays(date, -1))}
            >
              <ChevronIcon direction="left" />
            </button>
            <button
              type="button"
              className="today-page__date-nav"
              aria-label="翌日"
              onClick={() => onChangeDate(addDays(date, 1))}
            >
              <ChevronIcon direction="right" />
            </button>
            <label className="today-page__date-nav today-page__date-picker">
              <CalendarIcon />
              <input
                type="date"
                value={date}
                aria-label="日付を選択"
                onChange={(e) => {
                  if (e.target.value !== "") onChangeDate(e.target.value);
                }}
              />
            </label>
          </div>
          <p className="today-page__finish">
            終了予定{" "}
            {formatTime(estimatedFinishAt(tasks, new Date()).toISOString())}
          </p>
        </header>
        {dailySections.map((dailySection) => {
          const section = sections.find((s) => s.id === dailySection.sectionId);
          if (section === undefined) return null;

          return (
            <SectionGroup
              key={dailySection.id}
              section={section}
              dailySectionId={dailySection.id}
              tasks={tasksOf(dailySection.id)}
              actualMinutesOf={Task.actualMinutes}
              activeTaskId={activeTask?.id ?? null}
              shift={shift}
              onStartTask={onStartTask}
              onFinishTask={onFinishTask}
              onRestartTask={onRestartTask}
              onOpenTask={onOpenTask}
            />
          );
        })}
      </main>
      <DragOverlay modifiers={[restrictToVerticalAxis]}>
        {activeTask !== null && (
          <TaskRow
            task={activeTask}
            actualMinutes={Task.actualMinutes(activeTask)}
            overlay
            onStart={() => {}}
            onFinish={() => {}}
            onRestart={() => {}}
            onOpenDetail={() => {}}
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}
