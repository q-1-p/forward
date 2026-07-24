# タスクからルーチンを作成する機能 設計

## 背景・目的

現状、ルーチン（毎日/曜日指定で自動生成されるタスク）は「ルーチン」画面から新規に作成するしかない。日々のタスク運用の中で「これは繰り返しやってるから、ルーチン化したい」と気づくケースがあるが、その都度ルーチン画面に移動して名前・見積時間を入力し直す必要があり手間になっている。

本機能では、今日のタスク一覧に表示されている単発タスクから、その場でルーチンを作成できるようにする。

## 要件

- タスク詳細シートから「ルーチン化」操作を行える
- ルーチン化すると、そのタスクの `routineId` が新規作成されたルーチンに紐付く（元タスクは削除されず、ルーチンタスクとして扱われるようになる）
- ルーチン名・見積分はタスクの値を初期値として引き継ぐが、送信前にユーザーが編集できる
- 開始予定時刻・頻度（毎日/曜日指定）はタスクには存在しない情報のため、ユーザーが都度入力する
- 既にルーチンに紐付いているタスク（`routineId !== null`）は、ルーチン化操作の対象外とする（二重変換の防止）

## 設計

### API: `POST /tasks/:id/convert-to-routine`

[apps/api/src/routes/tasks.ts](../../../apps/api/src/routes/tasks.ts) に追加する。

- リクエストボディ: `{ estimatedMinutes: number, scheduledStartTime: string, frequency: RoutineFrequency }`
- 処理内容:
  1. 対象タスクを取得。存在しなければ404。既に `routine_id` が設定済みなら400（二重変換防止）
  2. タスクの `daily_section_id` から `daily_sections` テーブルを経由して `section_id` を逆引き
  3. `routines` テーブルに新規INSERT（`name` はタスクの `title` をそのまま使用）
  4. 対象タスクの `routine_id` を更新
  5. レスポンスとして `{ routine, task }`（作成されたルーチンと更新後タスク）を201で返す
- 実装は既存の `POST /routines` のロジック（`frequencyToColumns`, `toRoutine`）を流用する

### api-client

[packages/api-client/src/index.ts](../../../packages/api-client/src/index.ts) に `convertTaskToRoutine(taskId, input)` を追加する。

```
convertTaskToRoutine: (
  taskId: Task["id"],
  input: { estimatedMinutes: number; scheduledStartTime: string; frequency: RoutineFrequency },
) => Promise<{ routine: Routine; task: Task }>
```

### mobile UI

**[task-detail-sheet.tsx](../../../apps/mobile/src/components/domain/task/task-detail-sheet.tsx)**

- `task.routineId === null` の場合のみ「ルーチン化」ボタンを表示
- 押下で親コンポーネントに通知するコールバック（`onConvertToRoutine`）を呼ぶ

**[routine-add-sheet.tsx](../../../apps/mobile/src/components/domain/routine/routine-add-sheet.tsx)**

- 任意prop `initialName?: string`, `initialEstimatedMinutes?: number` を追加し、フォームの初期値に反映する
- 既存の「ルーチン画面からの新規追加」呼び出しは指定なしのままなので、既存動作に影響しない

**[App.tsx](../../../apps/mobile/src/App.tsx)**

- `convertingTask: Task | null` の状態を追加
- タスク詳細シートで「ルーチン化」が押されたら、タスク詳細シートを閉じ `convertingTask` をセットして `RoutineAddSheet` をタスクの `title`/`estimatedMinutes` を初期値にして開く
- `RoutineAddSheet` の送信時、`convertTaskToRoutine` を呼び出す。成功後は `useTasks`・`useRoutines` の両方を再取得（refetch）してタスク一覧とルーチン一覧を最新化する
  - この操作は複数の状態（tasks / routines）にまたがる複合更新であり、かつ低頻度操作のため、楽観的更新ではなくrefetchで整合性を取るシンプルな方式を採用する

**[use-tasks.ts](../../../apps/mobile/src/hooks/use-tasks.ts) / [use-routines.ts](../../../apps/mobile/src/hooks/use-routines.ts)**

- 既存の `refetch` を戻り値に含めて外部（App.tsx）から呼び出せるようにする

### ドメイン層（`@task/domain`）

変更なし。「既にルーチンに紐付いているタスクは変換不可」というルールはAPIルート内のガード条件で完結させ、ドメインモデルへの新規メソッド追加は行わない（YAGNI）。

## テスト方針

- API: `POST /tasks/:id/convert-to-routine` の正常系（ルーチン作成・タスク紐付け）、異常系（存在しないタスク、既にルーチン済みのタスク）
- 既存のドメイン・APIテストへの影響がないことを確認（型変更なしのため影響範囲は小さい想定）
- mobile UIは手動確認（開発サーバー上でルーチン化操作を実施し、タスク一覧・ルーチン一覧の反映を確認）

## スコープ外

- ルーチン化後にそのルーチンを解除する（タスクを再び単発タスクに戻す）操作は本設計に含まない
- 複数タスクの一括ルーチン化は含まない
