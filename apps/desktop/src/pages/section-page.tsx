import type { Section } from "@task/domain";
import "./section-page.css";

export function SectionPage({
  sections,
  onAddSection,
  onOpenSection,
}: {
  sections: readonly Section[];
  onAddSection: () => void;
  onOpenSection: (sectionTime: Section["time"]) => void;
}) {
  return (
    <main>
      <header className="page-header">
        <p className="page-header__title">セクション</p>
        <span className="page-header__spacer" />
        <button
          type="button"
          className="page-header__button page-header__button--primary"
          onClick={onAddSection}
        >
          セクションを追加
        </button>
      </header>

      {sections.length === 0 ? (
        <p className="page-empty">セクションがありません</p>
      ) : (
        <div className="data-table section-page__table">
          <div className="data-table__head">
            <span>セクション名</span>
            <span>開始時刻</span>
          </div>
          {sections.map((section) => (
            <button
              key={section.time}
              type="button"
              className="data-table__row"
              onClick={() => onOpenSection(section.time)}
            >
              <span className="section-page__name">{section.name}</span>
              <span className="data-table__cell--numeric data-table__cell--muted">
                {section.time}〜
              </span>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
