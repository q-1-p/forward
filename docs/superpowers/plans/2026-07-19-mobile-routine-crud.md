# モバイル ルーチンCRUD機能 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** モバイルアプリのルーチンタブに、ルーチンの一覧表示・追加・編集・削除（CRUD）機能を実装する。

**Architecture:** `apps/mobile/src/pages/today-page.tsx`とその周辺コンポーネント（`use-tasks.ts` / `add-task-sheet.tsx` / `task-detail-sheet.tsx`）の構造を模倣し、ルーチン版として対称的に実装する。domain層（`packages/domain`の`Routine` / `RoutineFrequency`）は変更しない。データはmock data + `useState`によるインメモリ管理（API・永続化なし）。

**Tech Stack:** React 19 + TypeScript, Vite, `@task/domain`（既存workspaceパッケージ）。

## Global Constraints

- 設計書: [docs/superpowers/specs/2026-07-19-モバイルルーチンCRUD-design.md](../specs/2026-07-19-モバイルルーチンCRUD-design.md)
- ルーチンから今日のタスクへの自動生成・API永続化・イレギュラーフラグは今回スコープ外（設計書のとおり）
- 頻度データは既存domain API `RoutineFrequency.daily()` / `RoutineFrequency.weekly(daysOfWeek)` をそのまま使う。バリデーション（曜日1つ以上必須）はUI側で行い、`RoutineFrequency.weekly([])`が例外を投げる状態を作らない
- 曜日は`0=日 ... 6=土`（domain側の既存定義に準拠）
- UIコンポーネントに新規の自動テストは追加しない。既存の`add-task-sheet.tsx`等と同じく、このプロジェクトのモバイルアプリには元々UIテストが無い（テストがあるのは`packages/domain`のみ）。代わりに最終タスク（Task 10）でブラウザによる手動動作確認を行う
- ファイル配置は既存パターンに従う: シート系コンポーネント（追加・詳細）は各自の`.css`を自分でimportする。ページ内の行コンポーネント（`RoutineRow`）はページの`.css`（`routine-page.css`）にスタイルを持たせる（`TaskRow`が`today-page.css`にスタイルを持つのと同じパターン）
- `.ts` / `.tsx`の編集後はPostToolUseフックが自動で`biome check --write`と`tsc -b`を実行する。各タスクのコマンドはフックが効かない状況（Bash経由の一括編集等）向けの保険として明記する
- コミットメッセージは`git log`の既存スタイルに合わせる: `feat(mobile): <内容>を実装`

---

## File Structure

- Modify: `apps/mobile/src/lib/format.ts` — `DAY_LABELS`定数と`formatFrequency`関数を追加
- Modify: `apps/mobile/src/mock-data.ts` — `initialRoutines`を追加
- Create: `apps/mobile/src/hooks/use-routines.ts` — ルーチンのCRUD状態管理フック
- Create: `apps/mobile/src/components/day-of-week-picker.tsx` / `day-of-week-picker.css` — 曜日複数選択チップ（追加・詳細シート共通）
- Create: `apps/mobile/src/components/routine-row.tsx` — ルーチン一覧の1行
- Modify: `apps/mobile/src/pages/routine-page.css` — `RoutineRow`用スタイル追加
- Modify: `apps/mobile/src/pages/routine-page.tsx` — スタブを一覧表示に置換
- Create: `apps/mobile/src/components/add-routine-sheet.tsx` / `add-routine-sheet.css` — ルーチン追加シート
- Create: `apps/mobile/src/components/routine-detail-sheet.tsx` / `routine-detail-sheet.css` — ルーチン編集・削除シート
- Modify: `apps/mobile/src/components/footer.tsx` — FABをroutineタブでも表示
- Modify: `apps/mobile/src/App.tsx` — 上記を統合配線

---

### Task 1: 頻度表示ユーティリティ

**Files:**

- Modify: `apps/mobile/src/lib/format.ts`

**Interfaces:**

- Produces: `DAY_LABELS: readonly string[]`（`["日","月","火","水","木","金","土"]`、indexが曜日番号）, `formatFrequency(frequency: RoutineFrequency): string`

- [ ] **Step 1: `format.ts`に定数と関数を追加**

`apps/mobile/src/lib/format.ts`の末尾に追加:

```ts
import type { RoutineFrequency } from "@task/domain";

export const DAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"];

export function formatFrequency(frequency: RoutineFrequency): string {
  if (frequency.type === "daily") return "毎日";
  return frequency.daysOfWeek.map((day) => DAY_LABELS[day]).join("・");
}
```

importは既存の先頭に追記せず、ファイル冒頭のimport文をまとめて配置する（他のimportが無いファイルなので新規に追加するだけでよい）。

- [ ] **Step 2: 型チェック確認**

Run: `cd /Users/home/Repositories/task && bunx tsc -b apps/mobile`
Expected: エラーなし（Write/Edit実行後は自動フックでも同じチェックが走る）

- [ ] **Step 3: コミット**

```bash
git add apps/mobile/src/lib/format.ts
git commit -m "feat(mobile): ルーチン頻度表示ユーティリティを実装"
```

---

### Task 2: mock ルーチンデータ

**Files:**

- Modify: `apps/mobile/src/mock-data.ts`

**Interfaces:**

- Consumes: `Routine.create` / `RoutineFrequency.daily` / `RoutineFrequency.weekly`（`@task/domain`、既存）
- Produces: `initialRoutines: readonly Routine[]`

- [ ] **Step 1: importとmockデータを追加**

`apps/mobile/src/mock-data.ts`のimport文を修正（`Routine`, `RoutineFrequency`を追加）:

```ts
import {
  DailySectionId,
  type Routine,
  RoutineFrequency,
  SectionId,
  SectionTimeRange,
  type Section as SectionType,
  Task,
} from "@task/domain";
```

ファイル末尾（`initialTasks`の後）に追加:

```ts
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
```

- [ ] **Step 2: 型チェック確認**

Run: `cd /Users/home/Repositories/task && bunx tsc -b apps/mobile`
Expected: エラーなし

- [ ] **Step 3: コミット**

```bash
git add apps/mobile/src/mock-data.ts
git commit -m "feat(mobile): ルーチンのmockデータを追加"
```

---

### Task 3: `useRoutines` フック

**Files:**

- Create: `apps/mobile/src/hooks/use-routines.ts`

**Interfaces:**

- Consumes: `initialRoutines`（Task 2で追加、`../mock-data`）, `Routine` / `RoutineFrequency`（`@task/domain`）
- Produces: `useRoutines(): { routines: readonly Routine[]; addRoutine(input: { name: string; estimatedMinutes: number; scheduledStartTime: string; frequency: RoutineFrequency }): void; updateRoutine(routineId: Routine["id"], changes: Pick<Routine, "name" | "estimatedMinutes" | "scheduledStartTime" | "frequency">): void; deleteRoutine(routineId: Routine["id"]): void }`

- [ ] **Step 1: フックを作成**

`apps/mobile/src/hooks/use-routines.ts`:

```ts
import { Routine, type RoutineFrequency } from "@task/domain";
import { useState } from "react";
import { initialRoutines } from "../mock-data";

export function useRoutines() {
  const [routines, setRoutines] = useState<readonly Routine[]>(initialRoutines);

  const addRoutine = (input: {
    name: string;
    estimatedMinutes: number;
    scheduledStartTime: string;
    frequency: RoutineFrequency;
  }) => {
    setRoutines((prev) => [...prev, Routine.create(input)]);
  };

  const updateRoutine = (
    routineId: Routine["id"],
    changes: Pick<
      Routine,
      "name" | "estimatedMinutes" | "scheduledStartTime" | "frequency"
    >,
  ) => {
    setRoutines((prev) =>
      prev.map((routine) =>
        routine.id === routineId ? { ...routine, ...changes } : routine,
      ),
    );
  };

  const deleteRoutine = (routineId: Routine["id"]) => {
    setRoutines((prev) => prev.filter((routine) => routine.id !== routineId));
  };

  return { routines, addRoutine, updateRoutine, deleteRoutine };
}
```

- [ ] **Step 2: 型チェック確認**

Run: `cd /Users/home/Repositories/task && bunx tsc -b apps/mobile`
Expected: エラーなし

- [ ] **Step 3: コミット**

```bash
git add apps/mobile/src/hooks/use-routines.ts
git commit -m "feat(mobile): useRoutinesフックを実装"
```

---

### Task 4: `DayOfWeekPicker` コンポーネント

**Files:**

- Create: `apps/mobile/src/components/day-of-week-picker.tsx`
- Create: `apps/mobile/src/components/day-of-week-picker.css`

**Interfaces:**

- Consumes: `DAY_LABELS`（Task 1で追加、`../lib/format`）
- Produces: `DayOfWeekPicker({ value: readonly number[]; onChange: (days: number[]) => void })` — 曜日チップ群。タップで`value`への追加/除外をトグルし、昇順ソートした配列を`onChange`に渡す

- [ ] **Step 1: コンポーネントを作成**

`apps/mobile/src/components/day-of-week-picker.tsx`:

```tsx
import { DAY_LABELS } from "../lib/format";
import "./day-of-week-picker.css";

export function DayOfWeekPicker({
  value,
  onChange,
}: {
  value: readonly number[];
  onChange: (days: number[]) => void;
}) {
  const toggle = (day: number) => {
    const next = value.includes(day)
      ? value.filter((d) => d !== day)
      : [...value, day];
    onChange(next.sort((a, b) => a - b));
  };

  return (
    <div className="day-of-week-picker">
      {DAY_LABELS.map((label, day) => (
        <button
          key={label}
          type="button"
          className={`day-of-week-picker__day${
            value.includes(day) ? " day-of-week-picker__day--active" : ""
          }`}
          onClick={() => toggle(day)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: CSSを作成**

`apps/mobile/src/components/day-of-week-picker.css`:

```css
.day-of-week-picker {
  display: flex;
  gap: 6px;
}

.day-of-week-picker__day {
  flex: 1;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 6px 0;
  background: var(--surface-muted);
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
}

.day-of-week-picker__day--active {
  background: var(--accent);
  color: var(--on-accent);
  border-color: var(--accent);
}
```

- [ ] **Step 3: 型チェック確認**

Run: `cd /Users/home/Repositories/task && bunx tsc -b apps/mobile`
Expected: エラーなし（このコンポーネントはまだどこからも呼ばれないため未使用でも問題ない）

- [ ] **Step 4: コミット**

```bash
git add apps/mobile/src/components/day-of-week-picker.tsx apps/mobile/src/components/day-of-week-picker.css
git commit -m "feat(mobile): 曜日選択チップコンポーネントを実装"
```

---

### Task 5: `RoutineRow` コンポーネント

**Files:**

- Create: `apps/mobile/src/components/routine-row.tsx`
- Modify: `apps/mobile/src/pages/routine-page.css`

**Interfaces:**

- Consumes: `formatFrequency` / `formatMinutes`（Task 1・既存、`../lib/format`）, `Routine`（`@task/domain`）
- Produces: `RoutineRow({ routine: Routine; onOpenDetail: () => void })`

- [ ] **Step 1: コンポーネントを作成**

`apps/mobile/src/components/routine-row.tsx`:

```tsx
import type { Routine } from "@task/domain";
import { formatFrequency, formatMinutes } from "../lib/format";

export function RoutineRow({
  routine,
  onOpenDetail,
}: {
  routine: Routine;
  onOpenDetail: () => void;
}) {
  return (
    <button type="button" className="routine-row" onClick={onOpenDetail}>
      <p className="routine-row__title">{routine.name}</p>
      <div className="routine-row__meta">
        <span>{routine.scheduledStartTime}</span>
        <span>見積{formatMinutes(routine.estimatedMinutes)}</span>
        <span>{formatFrequency(routine.frequency)}</span>
      </div>
    </button>
  );
}
```

- [ ] **Step 2: `routine-page.css`にスタイルを追加**

`apps/mobile/src/pages/routine-page.css`の末尾に追加（既存の`.routine-page` / `.routine-page__empty`はそのまま残す）:

```css
.routine-page__list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.routine-row {
  display: block;
  width: 100%;
  text-align: left;
  border: none;
  border-radius: 12px;
  padding: 10px 12px;
  background: var(--surface-muted);
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.routine-row__title {
  margin: 0 0 2px;
  font-size: 14px;
  color: var(--text-primary);
}

.routine-row__meta {
  display: flex;
  gap: 10px;
  font-size: 12px;
  color: var(--text-muted);
}
```

- [ ] **Step 3: 型チェック確認**

Run: `cd /Users/home/Repositories/task && bunx tsc -b apps/mobile`
Expected: エラーなし

- [ ] **Step 4: コミット**

```bash
git add apps/mobile/src/components/routine-row.tsx apps/mobile/src/pages/routine-page.css
git commit -m "feat(mobile): ルーチン一覧行コンポーネントを実装"
```

---

### Task 6: `RoutinePage` 更新

**Files:**

- Modify: `apps/mobile/src/pages/routine-page.tsx`

**Interfaces:**

- Consumes: `RoutineRow`（Task 5、`../components/routine-row`）, `Routine`（`@task/domain`）
- Produces: `RoutinePage({ routines: readonly Routine[]; onOpenRoutine: (routineId: Routine["id"]) => void })`

- [ ] **Step 1: スタブを一覧表示に置換**

`apps/mobile/src/pages/routine-page.tsx`全体を置換:

```tsx
import type { Routine } from "@task/domain";
import { RoutineRow } from "../components/routine-row";
import "./routine-page.css";

export function RoutinePage({
  routines,
  onOpenRoutine,
}: {
  routines: readonly Routine[];
  onOpenRoutine: (routineId: Routine["id"]) => void;
}) {
  if (routines.length === 0) {
    return (
      <main className="routine-page">
        <p className="routine-page__empty">ルーチンがありません</p>
      </main>
    );
  }

  return (
    <main className="routine-page">
      <div className="routine-page__list">
        {routines.map((routine) => (
          <RoutineRow
            key={routine.id}
            routine={routine}
            onOpenDetail={() => onOpenRoutine(routine.id)}
          />
        ))}
      </div>
    </main>
  );
}
```

- [ ] **Step 2: 型チェック確認**

Run: `cd /Users/home/Repositories/task && bunx tsc -b apps/mobile`
Expected: `App.tsx`がまだ`<RoutinePage />`を引数なしで呼んでいるためエラーになる。これはTask 10で`App.tsx`を更新するまで想定内。エラー内容が「`routines`と`onOpenRoutine`が不足している」ことを確認する

- [ ] **Step 3: コミット**

```bash
git add apps/mobile/src/pages/routine-page.tsx
git commit -m "feat(mobile): ルーチン一覧ページを実装"
```

---

### Task 7: `AddRoutineSheet` コンポーネント

**Files:**

- Create: `apps/mobile/src/components/add-routine-sheet.tsx`
- Create: `apps/mobile/src/components/add-routine-sheet.css`

**Interfaces:**

- Consumes: `DayOfWeekPicker`（Task 4）, `RoutineFrequency`（`@task/domain`）
- Produces: `AddRoutineSheet({ onSubmit: (input: { name: string; estimatedMinutes: number; scheduledStartTime: string; frequency: RoutineFrequency }) => void; onClose: () => void })`

- [ ] **Step 1: コンポーネントを作成**

`apps/mobile/src/components/add-routine-sheet.tsx`:

```tsx
import { RoutineFrequency } from "@task/domain";
import { type FormEvent, useState } from "react";
import { DayOfWeekPicker } from "./day-of-week-picker";
import "./add-routine-sheet.css";

export function AddRoutineSheet({
  onSubmit,
  onClose,
}: {
  onSubmit: (input: {
    name: string;
    estimatedMinutes: number;
    scheduledStartTime: string;
    frequency: RoutineFrequency;
  }) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState("");
  const [scheduledStartTime, setScheduledStartTime] = useState("07:00");
  const [frequencyType, setFrequencyType] = useState<"daily" | "weekly">(
    "daily",
  );
  const [selectedDays, setSelectedDays] = useState<number[]>([]);

  const canSubmit = frequencyType === "daily" || selectedDays.length > 0;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    const frequency =
      frequencyType === "daily"
        ? RoutineFrequency.daily()
        : RoutineFrequency.weekly(selectedDays);
    onSubmit({
      name: name.trim(),
      estimatedMinutes: Number(estimatedMinutes) || 0,
      scheduledStartTime,
      frequency,
    });
    onClose();
  };

  return (
    <div className="add-routine-sheet__overlay">
      <button
        type="button"
        className="add-routine-sheet__backdrop"
        onClick={onClose}
        aria-label="閉じる"
      />
      <form className="add-routine-sheet" onSubmit={submit}>
        <div className="add-routine-sheet__header">
          <span>ルーチンを追加</span>
          <button
            type="button"
            className="add-routine-sheet__close"
            onClick={onClose}
            aria-label="閉じる"
          >
            ×
          </button>
        </div>

        <input
          className="add-routine-sheet__title"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="ルーチン名"
        />

        <label className="add-routine-sheet__field">
          <span>見積(分)</span>
          <input
            type="number"
            min="0"
            value={estimatedMinutes}
            onChange={(event) => setEstimatedMinutes(event.target.value)}
            placeholder="0"
          />
        </label>

        <label className="add-routine-sheet__field">
          <span>開始予定時刻</span>
          <input
            type="time"
            value={scheduledStartTime}
            onChange={(event) => setScheduledStartTime(event.target.value)}
          />
        </label>

        <div className="add-routine-sheet__frequency-toggle">
          <button
            type="button"
            className={
              frequencyType === "daily"
                ? "add-routine-sheet__frequency-toggle--active"
                : ""
            }
            onClick={() => setFrequencyType("daily")}
          >
            毎日
          </button>
          <button
            type="button"
            className={
              frequencyType === "weekly"
                ? "add-routine-sheet__frequency-toggle--active"
                : ""
            }
            onClick={() => setFrequencyType("weekly")}
          >
            曜日指定
          </button>
        </div>

        {frequencyType === "weekly" && (
          <>
            <DayOfWeekPicker value={selectedDays} onChange={setSelectedDays} />
            {selectedDays.length === 0 && (
              <p className="add-routine-sheet__hint">
                曜日を1つ以上選択してください
              </p>
            )}
          </>
        )}

        <button
          type="submit"
          className="add-routine-sheet__submit"
          disabled={!canSubmit}
        >
          追加
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: CSSを作成**

`apps/mobile/src/components/add-routine-sheet.css`:

```css
.add-routine-sheet__overlay {
  position: fixed;
  inset: 0;
  z-index: 20;
}

.add-routine-sheet__backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: none;
  padding: 0;
  background: rgb(0 0 0 / 45%);
  cursor: default;
}

.add-routine-sheet {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  max-width: 480px;
  margin: 0 auto;
  background: var(--surface);
  border-radius: 16px 16px 0 0;
  border: 1px solid var(--border);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.add-routine-sheet__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 15px;
  font-weight: 500;
}

.add-routine-sheet__close {
  border: none;
  background: transparent;
  font-size: 18px;
  color: var(--text-muted);
  cursor: pointer;
  line-height: 1;
}

.add-routine-sheet__title {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px;
  background: var(--surface-muted);
  color: var(--text-primary);
  font-size: 15px;
}

.add-routine-sheet__field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  color: var(--text-secondary);
}

.add-routine-sheet__field select,
.add-routine-sheet__field input {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 6px 8px;
  background: var(--surface-muted);
  color: var(--text-primary);
}

.add-routine-sheet__frequency-toggle {
  display: flex;
  gap: 8px;
}

.add-routine-sheet__frequency-toggle button {
  flex: 1;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 8px;
  background: var(--surface-muted);
  color: var(--text-secondary);
  font-size: 13px;
  cursor: pointer;
}

.add-routine-sheet__frequency-toggle button.add-routine-sheet__frequency-toggle--active {
  background: var(--accent);
  color: var(--on-accent);
  border-color: var(--accent);
}

.add-routine-sheet__hint {
  margin: 0;
  font-size: 12px;
  color: var(--text-muted);
}

.add-routine-sheet__submit {
  border: none;
  border-radius: 8px;
  padding: 10px;
  background: var(--accent);
  color: var(--on-accent);
  font-size: 14px;
  cursor: pointer;
}

.add-routine-sheet__submit:disabled {
  opacity: 0.5;
  cursor: default;
}
```

Biomeの`useSortedClasses`等の警告が出た場合は自動フックの`--write`で解消される想定。`add-routine-sheet__frequency-toggle--active`のCSSセレクタが`button.class`となっている点は、`.add-routine-sheet__frequency-toggle button`のデフォルトスタイルより詳細度を上げるための意図的な実装（同名クラス衝突なし）。

- [ ] **Step 3: 型チェック確認**

Run: `cd /Users/home/Repositories/task && bunx tsc -b apps/mobile`
Expected: エラーなし（このコンポーネントはまだどこからも呼ばれないため未使用でも問題ない）

- [ ] **Step 4: コミット**

```bash
git add apps/mobile/src/components/add-routine-sheet.tsx apps/mobile/src/components/add-routine-sheet.css
git commit -m "feat(mobile): ルーチン追加シートを実装"
```

---

### Task 8: `RoutineDetailSheet` コンポーネント

**Files:**

- Create: `apps/mobile/src/components/routine-detail-sheet.tsx`
- Create: `apps/mobile/src/components/routine-detail-sheet.css`

**Interfaces:**

- Consumes: `DayOfWeekPicker`（Task 4）, `Routine` / `RoutineFrequency`（`@task/domain`）
- Produces: `RoutineDetailSheet({ routine: Routine; onSave: (changes: Pick<Routine, "name" | "estimatedMinutes" | "scheduledStartTime" | "frequency">) => void; onDelete: () => void; onClose: () => void })`

- [ ] **Step 1: コンポーネントを作成**

`apps/mobile/src/components/routine-detail-sheet.tsx`:

```tsx
import { type Routine, RoutineFrequency } from "@task/domain";
import { type FormEvent, useState } from "react";
import { DayOfWeekPicker } from "./day-of-week-picker";
import "./routine-detail-sheet.css";

export function RoutineDetailSheet({
  routine,
  onSave,
  onDelete,
  onClose,
}: {
  routine: Routine;
  onSave: (
    changes: Pick<
      Routine,
      "name" | "estimatedMinutes" | "scheduledStartTime" | "frequency"
    >,
  ) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(routine.name);
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    String(routine.estimatedMinutes),
  );
  const [scheduledStartTime, setScheduledStartTime] = useState(
    routine.scheduledStartTime,
  );
  const [frequencyType, setFrequencyType] = useState<"daily" | "weekly">(
    routine.frequency.type,
  );
  const [selectedDays, setSelectedDays] = useState<number[]>(
    routine.frequency.type === "weekly" ? [...routine.frequency.daysOfWeek] : [],
  );

  const canSubmit = frequencyType === "daily" || selectedDays.length > 0;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    const frequency =
      frequencyType === "daily"
        ? RoutineFrequency.daily()
        : RoutineFrequency.weekly(selectedDays);
    onSave({
      name: name.trim(),
      estimatedMinutes: Number(estimatedMinutes) || 0,
      scheduledStartTime,
      frequency,
    });
    onClose();
  };

  const handleDelete = () => {
    if (!window.confirm("このルーチンを削除しますか？")) return;
    onDelete();
    onClose();
  };

  return (
    <div className="routine-detail-sheet__overlay">
      <button
        type="button"
        className="routine-detail-sheet__backdrop"
        onClick={onClose}
        aria-label="閉じる"
      />
      <form className="routine-detail-sheet" onSubmit={submit}>
        <div className="routine-detail-sheet__header">
          <input
            className="routine-detail-sheet__title"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="ルーチン名"
          />
          <button
            type="button"
            className="routine-detail-sheet__close"
            onClick={onClose}
            aria-label="閉じる"
          >
            ×
          </button>
        </div>

        <label className="routine-detail-sheet__field">
          <span>見積(分)</span>
          <input
            type="number"
            min="0"
            value={estimatedMinutes}
            onChange={(event) => setEstimatedMinutes(event.target.value)}
          />
        </label>

        <label className="routine-detail-sheet__field">
          <span>開始予定時刻</span>
          <input
            type="time"
            value={scheduledStartTime}
            onChange={(event) => setScheduledStartTime(event.target.value)}
          />
        </label>

        <div className="routine-detail-sheet__frequency-toggle">
          <button
            type="button"
            className={
              frequencyType === "daily"
                ? "routine-detail-sheet__frequency-toggle--active"
                : ""
            }
            onClick={() => setFrequencyType("daily")}
          >
            毎日
          </button>
          <button
            type="button"
            className={
              frequencyType === "weekly"
                ? "routine-detail-sheet__frequency-toggle--active"
                : ""
            }
            onClick={() => setFrequencyType("weekly")}
          >
            曜日指定
          </button>
        </div>

        {frequencyType === "weekly" && (
          <>
            <DayOfWeekPicker value={selectedDays} onChange={setSelectedDays} />
            {selectedDays.length === 0 && (
              <p className="routine-detail-sheet__hint">
                曜日を1つ以上選択してください
              </p>
            )}
          </>
        )}

        <button
          type="submit"
          className="routine-detail-sheet__submit"
          disabled={!canSubmit}
        >
          保存
        </button>
        <button
          type="button"
          className="routine-detail-sheet__delete"
          onClick={handleDelete}
        >
          削除
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: CSSを作成**

`apps/mobile/src/components/routine-detail-sheet.css`:

```css
.routine-detail-sheet__overlay {
  position: fixed;
  inset: 0;
  z-index: 20;
}

.routine-detail-sheet__backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: none;
  padding: 0;
  background: rgb(0 0 0 / 45%);
  cursor: default;
}

.routine-detail-sheet {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  max-width: 480px;
  margin: 0 auto;
  background: var(--surface);
  border-radius: 16px 16px 0 0;
  border: 1px solid var(--border);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.routine-detail-sheet__header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.routine-detail-sheet__title {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 8px 10px;
  background: var(--surface-muted);
  color: var(--text-primary);
  font-size: 15px;
}

.routine-detail-sheet__close {
  border: none;
  background: transparent;
  font-size: 18px;
  color: var(--text-muted);
  cursor: pointer;
  line-height: 1;
}

.routine-detail-sheet__field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  color: var(--text-secondary);
}

.routine-detail-sheet__field select,
.routine-detail-sheet__field input {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 6px 8px;
  background: var(--surface-muted);
  color: var(--text-primary);
}

.routine-detail-sheet__frequency-toggle {
  display: flex;
  gap: 8px;
}

.routine-detail-sheet__frequency-toggle button {
  flex: 1;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 8px;
  background: var(--surface-muted);
  color: var(--text-secondary);
  font-size: 13px;
  cursor: pointer;
}

.routine-detail-sheet__frequency-toggle button.routine-detail-sheet__frequency-toggle--active {
  background: var(--accent);
  color: var(--on-accent);
  border-color: var(--accent);
}

.routine-detail-sheet__hint {
  margin: 0;
  font-size: 12px;
  color: var(--text-muted);
}

.routine-detail-sheet__submit {
  border: none;
  border-radius: 8px;
  padding: 10px;
  background: var(--accent);
  color: var(--on-accent);
  font-size: 14px;
  cursor: pointer;
}

.routine-detail-sheet__submit:disabled {
  opacity: 0.5;
  cursor: default;
}

.routine-detail-sheet__delete {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px;
  background: transparent;
  color: #e5484d;
  font-size: 14px;
  cursor: pointer;
}
```

- [ ] **Step 3: 型チェック確認**

Run: `cd /Users/home/Repositories/task && bunx tsc -b apps/mobile`
Expected: エラーなし（このコンポーネントはまだどこからも呼ばれないため未使用でも問題ない）

- [ ] **Step 4: コミット**

```bash
git add apps/mobile/src/components/routine-detail-sheet.tsx apps/mobile/src/components/routine-detail-sheet.css
git commit -m "feat(mobile): ルーチン詳細シートを実装"
```

---

### Task 9: `Footer` 更新（FABをroutineタブでも表示）

**Files:**

- Modify: `apps/mobile/src/components/footer.tsx`

**Interfaces:**

- Consumes: なし（既存の`AppView`型のみ）
- Produces: `Footer({ active: AppView; onChange: (view: AppView) => void; onAdd: () => void })`（`onAddTask`から`onAdd`へリネーム、FAB表示条件を撤廃）

- [ ] **Step 1: propと表示条件を変更**

`apps/mobile/src/components/footer.tsx`の`Footer`関数を置換（アイコン関数群はそのまま）:

```tsx
export function Footer({
  active,
  onChange,
  onAdd,
}: {
  active: AppView;
  onChange: (view: AppView) => void;
  onAdd: () => void;
}) {
  return (
    <footer className="app-footer">
      <button
        type="button"
        className={`app-footer__tab${active === "task" ? " app-footer__tab--active" : ""}`}
        onClick={() => onChange("task")}
      >
        <ListIcon />
        <span>Task</span>
      </button>

      <button
        type="button"
        className="app-footer__fab"
        onClick={onAdd}
        aria-label={active === "task" ? "タスクを追加" : "ルーチンを追加"}
      >
        <PlusIcon />
      </button>

      <button
        type="button"
        className={`app-footer__tab${active === "routine" ? " app-footer__tab--active" : ""}`}
        onClick={() => onChange("routine")}
      >
        <RoutineIcon />
        <span>Routine</span>
      </button>
    </footer>
  );
}
```

- [ ] **Step 2: 型チェック確認**

Run: `cd /Users/home/Repositories/task && bunx tsc -b apps/mobile`
Expected: `App.tsx`がまだ`onAddTask`propを渡しているためエラーになる（`onAdd`が必須・`onAddTask`は余剰）。これはTask 10で`App.tsx`を更新するまで想定内

- [ ] **Step 3: コミット**

```bash
git add apps/mobile/src/components/footer.tsx
git commit -m "feat(mobile): Footerの追加ボタンをルーチンタブでも表示"
```

---

### Task 10: `App.tsx` 統合配線 + ブラウザ動作確認

**Files:**

- Modify: `apps/mobile/src/App.tsx`

**Interfaces:**

- Consumes: `useRoutines`（Task 3）, `RoutinePage`（Task 6）, `AddRoutineSheet`（Task 7）, `RoutineDetailSheet`（Task 8）, `Footer`（Task 9、`onAdd`prop）

- [ ] **Step 1: `App.tsx`を書き換え**

`apps/mobile/src/App.tsx`全体を置換:

```tsx
import { useState } from "react";
import "./app.css";
import { AddRoutineSheet } from "./components/add-routine-sheet";
import { AddTaskSheet } from "./components/add-task-sheet";
import { type AppView, Footer } from "./components/footer";
import { RoutineDetailSheet } from "./components/routine-detail-sheet";
import { TaskDetailSheet } from "./components/task-detail-sheet";
import { useRoutines } from "./hooks/use-routines";
import { useTasks } from "./hooks/use-tasks";
import { dailySections, sections } from "./mock-data";
import { RoutinePage } from "./pages/routine-page";
import { TodayPage } from "./pages/today-page";

function App() {
  const [view, setView] = useState<AppView>("task");
  const [isAdding, setIsAdding] = useState(false);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [openRoutineId, setOpenRoutineId] = useState<string | null>(null);
  const {
    tasks,
    startTask,
    finishTask,
    addTask,
    updateTaskDetails,
    deleteTask,
    moveTask,
  } = useTasks();
  const { routines, addRoutine, updateRoutine, deleteRoutine } = useRoutines();

  const openTask = tasks.find((t) => t.id === openTaskId);
  const openRoutine = routines.find((r) => r.id === openRoutineId);

  return (
    <div className="app">
      <div className="app__content">
        {view === "task" ? (
          <TodayPage
            tasks={tasks}
            onStartTask={startTask}
            onFinishTask={finishTask}
            onOpenTask={setOpenTaskId}
            onMoveTask={moveTask}
          />
        ) : (
          <RoutinePage routines={routines} onOpenRoutine={setOpenRoutineId} />
        )}
      </div>

      <Footer
        active={view}
        onChange={setView}
        onAdd={() => setIsAdding(true)}
      />

      {isAdding && view === "task" && (
        <AddTaskSheet
          sections={sections}
          dailySections={dailySections}
          onSubmit={addTask}
          onClose={() => setIsAdding(false)}
        />
      )}

      {isAdding && view === "routine" && (
        <AddRoutineSheet
          onSubmit={addRoutine}
          onClose={() => setIsAdding(false)}
        />
      )}

      {openTask !== undefined && (
        <TaskDetailSheet
          task={openTask}
          sections={sections}
          dailySections={dailySections}
          onSave={(changes) => updateTaskDetails(openTask.id, changes)}
          onDelete={() => deleteTask(openTask.id)}
          onClose={() => setOpenTaskId(null)}
        />
      )}

      {openRoutine !== undefined && (
        <RoutineDetailSheet
          routine={openRoutine}
          onSave={(changes) => updateRoutine(openRoutine.id, changes)}
          onDelete={() => deleteRoutine(openRoutine.id)}
          onClose={() => setOpenRoutineId(null)}
        />
      )}
    </div>
  );
}

export default App;
```

- [ ] **Step 2: 型チェック確認**

Run: `cd /Users/home/Repositories/task && bunx tsc -b apps/mobile`
Expected: エラーなし（Task 6・Task 9で残っていた想定内エラーがここで解消される）

- [ ] **Step 3: コミット**

```bash
git add apps/mobile/src/App.tsx
git commit -m "feat(mobile): ルーチンCRUD機能をアプリに統合"
```

- [ ] **Step 4: ブラウザで動作確認**

1. `preview_start`で`apps/mobile`の開発サーバーを起動しブラウザタブを開く
2. Footerの「Routine」タブに切り替え、mockの2件（日次プランニング・ゴミ出し）が表示されることを確認
3. FABをタップし「ルーチンを追加」シートが開くことを確認。名前・見積・開始予定時刻を入力し「毎日」のまま追加 → 一覧に3件目が増えることを確認
4. 再度FABをタップし、「曜日指定」に切り替え、曜日を選択しない状態で「追加」ボタンが無効化されていること、ヒント文言が出ることを確認。次に曜日を1つ選び、追加ボタンが有効化され、送信できることを確認
5. 一覧の行をタップし詳細シートが開くこと、頻度・時刻・見積を編集して保存すると一覧の表示が更新されることを確認
6. 詳細シートの「削除」をタップし確認ダイアログでOKを選ぶと一覧から消えることを確認
7. Taskタブに戻り、FABが引き続き「タスクを追加」として機能すること（既存機能のデグレがないこと）を確認
8. `read_console_messages`でコンソールエラーが出ていないことを確認

問題が見つかった場合は該当タスクのコードに戻って修正し、Step 2から再確認する。

---

## Self-Review

- **Spec coverage:** 設計書の「やること」4項目（一覧表示・追加・編集削除・頻度設定）はTask 5-8・10でそれぞれ実装。「App.tsx / Footer 変更」はTask 9-10。「データ変換」（domain APIそのまま利用、曜日1つ以上必須のバリデーション）はTask 7-8で実装。「テスト」方針（UI自動テストなし、実装後にブラウザ確認）はTask 10 Step 4で担保。スコープ外3項目（自動生成・永続化・イレギュラーフラグ）は着手しない
- **Placeholder scan:** 各ステップのコードは完全な内容を記載済み。TBD/TODOなし
- **Type consistency:** `Routine["id"]` / `Pick<Routine, "name" | "estimatedMinutes" | "scheduledStartTime" | "frequency">`の型は`use-routines.ts`（Task 3）と`routine-detail-sheet.tsx`（Task 8）で一致。`Footer`の`onAdd`propは Task 9（定義）と Task 10（`App.tsx`から`onAdd={...}`で渡す）で一致。`DayOfWeekPicker`の`value: readonly number[]` / `onChange: (days: number[]) => void`はTask 4（定義）とTask 7・8（呼び出し）で一致
