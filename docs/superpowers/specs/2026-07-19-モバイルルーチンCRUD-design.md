# モバイル ルーチンCRUD機能 設計

## 背景

[projectbrief.md](../../memory-bank/projectbrief.md)のMVP必須機能「ルーチン定義とタスク自動生成」のうち、ルーチン定義（CRUD）部分を実装する。タスク自動生成は次フェーズとし、今回はスコープ外とする。

現状、`apps/mobile/src/pages/routine-page.tsx`は「ルーチン機能は準備中です」と表示するだけのスタブで、永続化・API連携は未実装。domain層（`packages/domain`）には`Routine`・`RoutineFrequency`・`RoutineId`のデータモデルが実装済み。

今日のタスクページ（`today-page.tsx` / `use-tasks.ts` / `add-task-sheet.tsx` / `task-detail-sheet.tsx`）と対称の構造で実装し、既存パターンを踏襲する。

## スコープ

### やること

- ルーチンの一覧表示（ルーチンタブ）
- ルーチンの追加（Footerの＋ボタンから）
- ルーチンの編集・削除（一覧の行タップから編集シートを開く）
- 頻度設定（毎日 / 曜日指定）

### やらないこと（次フェーズ以降）

- ルーチンから今日のタスクへの自動生成
- API・DB永続化（現状同様、mock data + `useState`によるインメモリ管理）
- イレギュラーフラグ・イレギュラー発生率集計

## コンポーネント構成

today-page系と対称の構造で新規追加する。

- **`useRoutines`**（新規 hook）
  `use-tasks.ts`を模倣し、`useState<readonly Routine[]>`でmock初期データを保持。`addRoutine` / `updateRoutine` / `deleteRoutine`を提供する。

- **`RoutinePage`**（既存スタブを置換）
  ルーチン一覧を表示する。行タップで編集シートを開く。0件時は既存の空表示メッセージ（`routine-page__empty`）を維持する。

- **`RoutineRow`**（新規コンポーネント）
  1行に以下を表示: 名前 / 開始予定時刻 / 見積(分) / 頻度サマリ（「毎日」「月・水・金」など）。

- **`AddRoutineSheet`**（新規コンポーネント、`add-task-sheet.tsx`と対）
  フィールド: 名前・見積(分)・開始予定時刻(`type="time"`)・頻度（毎日 / 曜日指定トグル。曜日指定時は日〜土のチップで複数選択）。

- **`RoutineDetailSheet`**（新規コンポーネント、`task-detail-sheet.tsx`と対）
  `AddRoutineSheet`と同じフィールド構成に加え、保存ボタン・削除ボタン（`window.confirm`による削除確認、既存の`TaskDetailSheet`と同一パターン）を持つ。

## App.tsx / Footer 変更

- `App`に`useRoutines`を追加し、`RoutinePage`へpropsとして渡す。
- `Footer`の`onAddTask`を一般化するか`onAddRoutine`を追加し、`view`に応じて呼び分ける。FABの表示条件（`footer.tsx`で`active === "task"`時のみ表示）を`task` / `routine`両タブに拡張する。
- 追加シートの開閉状態（`isAdding`）は共通のまま、`view`に応じて「タスク追加」か「ルーチン追加」かをApp側で分岐する。

## データ変換

- 頻度は既存domain APIの`RoutineFrequency.daily()` / `RoutineFrequency.weekly(daysOfWeek)`をそのまま利用する。
- `RoutineFrequency.weekly`は空配列を渡すとエラーを投げる仕様のため、曜日チップは最低1つ選択必須のバリデーションをフォーム側（送信前チェック）に追加する。
- 曜日は`0=日 ... 6=土`（domain側の既存定義に準拠）。

## テスト

- domain層（`Routine` / `RoutineFrequency`）は既存テストがあり変更しないため追加テスト不要。
- UIコンポーネントの新規自動テストは追加しない（既存の`add-task-sheet.tsx`等にも自動テストがなく、プロジェクトの現状パターンに合わせる）。実装後にブラウザでの動作確認を行う。
