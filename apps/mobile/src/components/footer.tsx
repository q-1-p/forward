export type AppView = "task" | "routine";

function ListIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M4 6h16M4 12h16M4 18h10"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RoutineIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M17 2 21 6M21 6 17 10M21 6H8a5 5 0 0 0-5 5M7 22 3 18M3 18 7 14M3 18H16a5 5 0 0 0 5-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d="M12 5v14M5 12h14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Footer({
  active,
  onChange,
  onAddTask,
}: {
  active: AppView;
  onChange: (view: AppView) => void;
  onAddTask: () => void;
}) {
  return (
    <footer className="app-footer">
      <button
        type="button"
        className={`app-footer__tab${active === "task" ? " app-footer__tab--active" : ""}`}
        onClick={() => onChange("task")}
      >
        <ListIcon />
        <span>Task</span>
      </button>

      {active === "task" && (
        <button
          type="button"
          className="app-footer__fab"
          onClick={onAddTask}
          aria-label="タスクを追加"
        >
          <PlusIcon />
        </button>
      )}

      <button
        type="button"
        className={`app-footer__tab${active === "routine" ? " app-footer__tab--active" : ""}`}
        onClick={() => onChange("routine")}
      >
        <RoutineIcon />
        <span>Routine</span>
      </button>
    </footer>
  );
}
