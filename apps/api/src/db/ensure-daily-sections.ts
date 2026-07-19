import type { DailySectionRow, SectionRow } from "./rows.js";

// 指定日のdaily_sectionsを、未生成のsectionについて自動生成してから全件返す。
export const ensureDailySections = async (
  db: D1Database,
  date: string,
): Promise<DailySectionRow[]> => {
  const { results: allSections } = await db
    .prepare("SELECT * FROM sections")
    .all<SectionRow>();
  const { results: existing } = await db
    .prepare("SELECT * FROM daily_sections WHERE date = ?")
    .bind(date)
    .all<DailySectionRow>();

  const existingSectionIds = new Set(existing.map((d) => d.section_id));
  const missing = allSections.filter((s) => !existingSectionIds.has(s.id));

  if (missing.length > 0) {
    const inserts = missing.map((s) => {
      const id = crypto.randomUUID();
      return db
        .prepare(
          // 並行リクエストが同時に生成を試みても片方が静かに勝つように OR IGNORE
          "INSERT OR IGNORE INTO daily_sections (id, section_id, date, start, end) VALUES (?, ?, ?, ?, ?)",
        )
        .bind(id, s.id, date, s.start, s.end);
    });
    await db.batch(inserts);
  }

  const { results } = await db
    .prepare("SELECT * FROM daily_sections WHERE date = ? ORDER BY start")
    .bind(date)
    .all<DailySectionRow>();
  return results;
};
