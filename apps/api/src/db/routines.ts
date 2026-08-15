import type { RoutineFrequency } from "@task/domain";
import type { RoutineRow } from "./rows.js";

export type NewRoutine = {
  sectionId: string;
  name: string;
  estimatedMinutes: number;
  scheduledStartTime: string;
  frequency: RoutineFrequency;
  // 省略時は有効。タスク追加から実績の器だけを作る動線ではfalseを指定する
  enabled?: boolean;
};

export const newRoutineRow = (input: NewRoutine): RoutineRow => ({
  id: crypto.randomUUID(),
  section_id: input.sectionId,
  name: input.name,
  estimated_minutes: input.estimatedMinutes,
  scheduled_start_time: input.scheduledStartTime,
  frequency: JSON.stringify(input.frequency),
  enabled: input.enabled === false ? 0 : 1,
});

export const insertRoutine = (db: D1Database, row: RoutineRow) =>
  db
    .prepare(
      "INSERT INTO routines (id, section_id, name, estimated_minutes, scheduled_start_time, frequency, enabled) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      row.id,
      row.section_id,
      row.name,
      row.estimated_minutes,
      row.scheduled_start_time,
      row.frequency,
      row.enabled,
    );
