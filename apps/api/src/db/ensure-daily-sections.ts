import type { DailySectionRow, SectionRow } from "./rows.js";

// 指定日のdaily_sectionsを、未生成の日について自動生成してから全件返す。
// daily_sectionsはname/timeのスナップショットとして自立し、sectionsとは紐付かない。
// 生成済みの日には触れない（セクションの追加・時刻・名前変更は、まだ開いていない日以降の生成分から反映）。
export const ensureDailySections = async (
  db: D1Database,
  date: string,
): Promise<DailySectionRow[]> => {
  const { results: existing } = await db
    .prepare("SELECT * FROM daily_sections WHERE date = ? ORDER BY time")
    .bind(date)
    .all<DailySectionRow>();

  // すでに1件でも作られている日には追加しない
  if (existing.length > 0) return existing;

  const { results: allSections } = await db
    .prepare("SELECT * FROM sections")
    .all<SectionRow>();

  if (allSections.length > 0) {
    const inserts = allSections.map((s) => {
      const id = crypto.randomUUID();
      return db
        .prepare(
          // 並行リクエストが同時に生成を試みても片方が静かに勝つように OR IGNORE
          "INSERT OR IGNORE INTO daily_sections (id, date, name, time) VALUES (?, ?, ?, ?)",
        )
        .bind(id, date, s.name, s.time);
    });
    await db.batch(inserts);
  }

  const { results } = await db
    .prepare("SELECT * FROM daily_sections WHERE date = ? ORDER BY time")
    .bind(date)
    .all<DailySectionRow>();
  return results;
};
