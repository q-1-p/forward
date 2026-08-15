# 0008. app-coreでのドラッグ&ドロップ状態の共有

## Status

Accepted

## Context

- 並び替えのD&Dは`@dnd-kit/core`で実装している（[ADR-0003](0003-並び替えドラッグ&ドロップの実装方式.md)）。
- モバイルとデスクトップの`today-page.tsx`に、掴んだタスクの保持・重なった行の上下判定・落とした先の移動位置の算出が**67行そのまま重複**していた。差分はセンサーの起動条件だけ（デスクトップはマウスの移動しきい値、モバイルは長押し＋タッチ）。
- [設計方針.md](../設計方針.md)の「UIの共通化の線引き」により、UIコンポーネントは端末ごとに別々に持ち、UIに依存しない処理は`packages/app-core`へ集約する方針。D&Dの並び替えロジックはUIコンポーネントではないが、`@dnd-kit/core`というUIライブラリの型（`DragEndEvent`等）に触れる点で、これまでapp-coreに置いてきたもの（API呼び出し・日時整形）とは性格が異なる。

## Decision

`useTaskDnd`フックとして`packages/app-core`へ集約し、app-coreに`@dnd-kit/core`への依存を持たせる。

- フックは`activeTask`・`shift`（動かす直下1行）・`tasksOf`・`dndContextProps`を返す。
- センサーは端末ごとに操作感が異なるため共通化せず、各アプリが用意して`<DndContext sensors={sensors} {...dndContextProps}>`の形で合成する。
- ドロップ先のid規則（`section:`接頭辞）はフック側の`dropTargetIdOf()`に閉じ込め、文字列リテラルの散在をなくす。

## Consequences

- app-coreは「UIライブラリに一切依存しない」層ではなくなる。ただし依存先はイベントの型と`Modifier`型のみで、DOMやコンポーネントの描画には関与しない。
- 並び替えの判定を直すときの修正箇所が1つになる。ADR-0003で決めた「他行は静止」の実装が両アプリで食い違う余地がなくなる。
- 代替案として「純粋関数（落とし先の算出）だけをapp-coreへ出し、dnd-kitの配線は各アプリに残す」も検討したが、状態（`activeTask`・`shift`）とイベントハンドラの対応付けが重複したまま30行程度残るため採らなかった。
