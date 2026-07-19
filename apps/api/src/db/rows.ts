import {
  type DailySection,
  DailySectionId,
  type Routine,
  type RoutineFrequency,
  RoutineId,
  type Section,
  SectionId,
  SectionTimeRange,
  type Task,
  TaskId,
} from "@task/domain";

export type SectionRow = {
  id: string;
  name: string;
  start: string;
  end: string;
};

export const toSection = (row: SectionRow): Section => ({
  id: SectionId(row.id),
  name: row.name,
  timeRange: SectionTimeRange.of(row.start, row.end),
});

export type DailySectionRow = {
  id: string;
  section_id: string;
  date: string;
  start: string;
  end: string;
};

export const toDailySection = (row: DailySectionRow): DailySection => ({
  id: DailySectionId(row.id),
  sectionId: SectionId(row.section_id),
  date: row.date,
  timeRange: SectionTimeRange.of(row.start, row.end),
});

export type RoutineRow = {
  id: string;
  section_id: string;
  name: string;
  estimated_minutes: number;
  scheduled_start_time: string;
  frequency_type: string;
  frequency_days_of_week: string | null;
};

export const toRoutine = (row: RoutineRow): Routine => ({
  id: RoutineId(row.id),
  sectionId: SectionId(row.section_id),
  name: row.name,
  estimatedMinutes: row.estimated_minutes,
  scheduledStartTime: row.scheduled_start_time,
  frequency: toFrequency(row.frequency_type, row.frequency_days_of_week),
});

export const toFrequency = (
  type: string,
  daysOfWeekJson: string | null,
): RoutineFrequency =>
  type === "weekly"
    ? { type: "weekly", daysOfWeek: JSON.parse(daysOfWeekJson ?? "[]") }
    : { type: "daily" };

export const frequencyToColumns = (
  frequency: RoutineFrequency,
): { type: string; daysOfWeek: string | null } =>
  frequency.type === "weekly"
    ? { type: "weekly", daysOfWeek: JSON.stringify(frequency.daysOfWeek) }
    : { type: "daily", daysOfWeek: null };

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
