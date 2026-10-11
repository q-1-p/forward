import type { Section } from "@task/domain";
import "./section-page.css";

export function SectionPage({
  sections,
  onOpenSection,
}: {
  sections: readonly Section[];
  onOpenSection: (sectionTime: Section["time"]) => void;
}) {
  if (sections.length === 0) {
    return (
      <main className="section-page">
        <p className="section-page__empty">セクションがありません</p>
      </main>
    );
  }

  return (
    <main className="section-page">
      <div className="section-page__list">
        {sections.map((section) => (
          <button
            key={section.time}
            type="button"
            className="section-row"
            onClick={() => onOpenSection(section.time)}
          >
            <p className="section-row__title">{section.name}</p>
            <div className="section-row__meta">
              <span>{section.time}〜</span>
            </div>
          </button>
        ))}
      </div>
    </main>
  );
}
