import type { TaskSuggestion } from "@task/api-client";
import { DailySection, type Routine } from "@task/domain";
import { type FormEvent, useState } from "react";
import { toTimeInputValue } from "../lib/format";
import type { RoutineChanges } from "./use-routines";
import { useTaskSuggestions } from "./use-task-suggestions";

// 今の時間帯のセクション。追加するタスクの初期値にする
const currentDailySectionId = (dailySections: readonly DailySection[]) =>
  (
    DailySection.findForTime(
      dailySections,
      toTimeInputValue(new Date().toISOString()),
    ) ?? dailySections[0]
  ).id;

// タスク追加フォームの入力状態。見た目（ダイアログ／シート）は端末ごとに別で持つ
export function useTaskDraft({
  dailySections,
  onCreateRoutine,
  onSubmit,
  onClose,
}: {
  dailySections: readonly DailySection[];
  onCreateRoutine: (input: RoutineChanges) => Promise<Routine | undefined>;
  onSubmit: (
    dailySectionId: DailySection["id"],
    title: string,
    estimatedMinutes: number,
    routineId: Routine["id"] | null,
  ) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [dailySectionId, setDailySectionId] = useState(
    currentDailySectionId(dailySections),
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [routineId, setRoutineId] = useState<Routine["id"] | null>(null);
  // 実績を溜める器として先に作る無効ルーチンの下書き（過去タスク由来の候補を選んだとき）
  const [routineDraft, setRoutineDraft] = useState<TaskSuggestion | null>(null);
  const suggestions = useTaskSuggestions(title);

  const applySuggestion = (suggestion: TaskSuggestion) => {
    setTitle(suggestion.title);
    setEstimatedMinutes(String(suggestion.estimatedMinutes));
    const matched = DailySection.findForTime(
      dailySections,
      suggestion.sectionTime,
    );
    if (matched !== undefined) setDailySectionId(matched.id);
    setShowSuggestions(false);
    // 過去タスク由来なら、実績を溜める器として無効ルーチンを先に作ってから紐付ける
    if (suggestion.routineId === null) setRoutineDraft(suggestion);
    else setRoutineId(suggestion.routineId);
  };

  return {
    title,
    dailySectionId,
    setDailySectionId,
    estimatedMinutes,
    setEstimatedMinutes,
    suggestions: showSuggestions ? suggestions : [],
    routineDraft,
    closeRoutineDraft: () => setRoutineDraft(null),
    applySuggestion,

    changeTitle: (value: string) => {
      setTitle(value);
      setShowSuggestions(true);
      // 手入力で候補から離れたらルーチンの紐付けも外す
      setRoutineId(null);
    },
    openSuggestions: () => setShowSuggestions(true),
    hideSuggestions: () => setShowSuggestions(false),

    createRoutine: async (input: RoutineChanges) => {
      const routine = await onCreateRoutine(input);
      if (routine === undefined) return;
      setRoutineId(routine.id);
      setTitle(routine.name);
      setEstimatedMinutes(String(routine.estimatedMinutes));
    },

    submit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      onSubmit(
        dailySectionId,
        title.trim(),
        Number(estimatedMinutes) || 0,
        routineId,
      );
      onClose();
    },
  };
}
