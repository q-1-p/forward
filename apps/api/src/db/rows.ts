import {
  type DailySection,
  DailySectionId,
  type Routine,
  type RoutineFrequency,
  RoutineId,
  type Section,
  type Task,
  TaskId,
} from "@task/domain";

export type SectionRow = {
  time: string;
  name: string;
};

export const toSection = (row: SectionRow): Section => ({
  name: row.name,
  time: row.time,
});

export type DailySectionRow = {
  id: string;
  date: string;
  name: string;
  time: string;
};

export const toDailySection = (row: DailySectionRow): DailySection => ({
  id: DailySectionId(row.id),
  date: row.date,
  name: row.name,
  time: row.time,
});

export type RoutineRow = {
  id: string;
  name: string;
  estimated_minutes: number;
  scheduled_start_time: string;
  frequency: string; // RoutineFrequencyのJSON
  enabled: number;
};

export const toRoutine = (row: RoutineRow): Routine => ({
  id: RoutineId(row.id),
  name: row.name,
  estimatedMinutes: row.estimated_minutes,
  scheduledStartTime: row.scheduled_start_time,
  frequency: JSON.parse(row.frequency) as RoutineFrequency,
  enabled: row.enabled === 1,
});

export type TaskRow = {
  id: string;
  routine_id: string | null;
  daily_section_id: string;
  order: number;
  title: string;
  estimated_minutes: number;
  started_at: string | null;
  finished_at: string | null;
  is_irregular: number | null;
};

export const toTask = (row: TaskRow): Task => ({
  id: TaskId(row.id),
  routineId: row.routine_id === null ? null : RoutineId(row.routine_id),
  dailySectionId: DailySectionId(row.daily_section_id),
  order: row.order,
  title: row.title,
  estimatedMinutes: row.estimated_minutes,
  startedAt: row.started_at,
  finishedAt: row.finished_at,
  isIrregular: row.is_irregular === null ? null : row.is_irregular === 1,
});

// SQLiteにbooleanはないので0/1で持つ。nullは「未記録」の意味を持つためそのまま残す
export const toSqlFlag = (value: boolean | null): number | null =>
  value === null ? null : value ? 1 : 0;
