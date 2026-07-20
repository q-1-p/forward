import type { AppView } from "./site-footer";
import "./site-header.css";

const VIEW_LABELS: Record<AppView, string> = {
  task: "Task",
  routine: "Routine",
  section: "Section",
};

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M4 7h16M4 12h16M4 17h16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SiteHeader({
  view,
  onOpenMenu,
}: {
  view: AppView;
  onOpenMenu: () => void;
}) {
  return (
    <header className="site-header">
      <p className="site-header__title">{VIEW_LABELS[view]}</p>
      <button
        type="button"
        className="site-header__menu"
        onClick={onOpenMenu}
        aria-label="メニューを開く"
      >
        <MenuIcon />
      </button>
    </header>
  );
}
