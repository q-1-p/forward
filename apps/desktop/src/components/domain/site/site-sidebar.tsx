import "./site-sidebar.css";

export type AppView = "task" | "routine" | "section";

const VIEWS = [
  { id: "task", label: "タスク", icon: ListIcon },
  { id: "routine", label: "ルーチン", icon: RoutineIcon },
  { id: "section", label: "セクション", icon: SectionIcon },
] as const satisfies readonly { id: AppView; label: string; icon: unknown }[];

function ListIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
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
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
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

function SectionIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M4 5h16M4 12h16M4 19h16M9 2v6M15 9v6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SiteSidebar({
  active,
  onChange,
  onLogout,
}: {
  active: AppView;
  onChange: (view: AppView) => void;
  onLogout: () => void;
}) {
  return (
    <nav className="site-sidebar">
      <p className="site-sidebar__brand">Task</p>
      <ul className="site-sidebar__nav">
        {VIEWS.map(({ id, label, icon: Icon }) => (
          <li key={id}>
            <button
              type="button"
              className={`site-sidebar__item${
                active === id ? " site-sidebar__item--active" : ""
              }`}
              onClick={() => onChange(id)}
              aria-current={active === id ? "page" : undefined}
            >
              <Icon />
              <span>{label}</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="site-sidebar__logout" onClick={onLogout}>
        ログアウト
      </button>
    </nav>
  );
}
