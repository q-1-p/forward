import {
  DailySectionId,
  Routine,
  RoutineFrequency,
  SectionId,
  SectionTimeRange,
  type Section as SectionType,
  Task,
} from "@task/domain";

// セクションは未実装のため、今日のタスクページ確認用の仮データ。
// IDはリロードのたびに変わらないよう固定値にする（下書きの永続化キーがセクションIDに紐付くため）。
const today = new Date().toISOString().slice(0, 10);

const section = (
  id: string,
  name: string,
  start: string,
  end: string,
): SectionType => ({
  id: SectionId(id),
  name,
  timeRange: SectionTimeRange.of(start, end),
});

const morningSection = section("section-morning", "午前", "06:00", "12:00");
const noonSection = section("section-noon", "昼", "12:00", "17:30");
const eveningSection = section("section-evening", "夕方", "17:30", "21:30");
const nightSection = section("section-night", "夜", "21:30", "23:59");

export const sections = [
  morningSection,
  noonSection,
  eveningSection,
  nightSection,
];

export const dailySections = sections.map((s) => ({
  id: DailySectionId(`daily-${s.id}-${today}`),
  sectionId: s.id,
  date: today,
  timeRange: s.timeRange,
}));

const morning = dailySections[0].id;
const noon = dailySections[1].id;
const evening = dailySections[2].id;
const night = dailySections[3].id;

export const initialTasks = [
  Task.finish(
    Task.start(
      Task.create({
        title: "着替える",
        estimatedMinutes: 2,
        dailySectionId: morning,
        order: 0,
      }),
      `${today}T07:07:00.000Z`,
    ),
    `${today}T07:10:00.000Z`,
  ),
  Task.start(
    Task.create({
      title: "日次プランニング",
      estimatedMinutes: 15,
      dailySectionId: morning,
      order: 1,
    }),
    `${today}T07:16:00.000Z`,
  ),
  Task.create({
    title: "THE PERSONAL GYM",
    estimatedMinutes: 63,
    dailySectionId: morning,
    order: 2,
  }),
  Task.create({
    title: "昼食を食べる",
    estimatedMinutes: 20,
    dailySectionId: noon,
    order: 0,
  }),
  Task.create({
    title: "洗濯物を取り込む",
    estimatedMinutes: 5,
    dailySectionId: evening,
    order: 0,
  }),
  Task.create({
    title: "シャワーを浴びる",
    estimatedMinutes: 12,
    dailySectionId: night,
    order: 0,
  }),
];

export const initialRoutines: readonly Routine[] = [
  Routine.create({
    name: "日次プランニング",
    estimatedMinutes: 15,
    scheduledStartTime: "07:00",
    frequency: RoutineFrequency.daily(),
  }),
  Routine.create({
    name: "ゴミ出し",
    estimatedMinutes: 5,
    scheduledStartTime: "08:00",
    frequency: RoutineFrequency.weekly([1, 4]),
  }),
];
