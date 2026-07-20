# System Patterns

アーキテクチャと実装上の設計判断を記録する。詳細な個別決定は `docs/adr/` を参照。

## 構成

- モノレポ構成（[ADR-0001](../adr/0001-モノレポ構成.md)）
  - `packages/domain`：データモデル（Task／Section／DailySection／Routine）
  - `apps/mobile`：モバイル用UI
  - `apps/desktop`：デスクトップ用UI
  - `apps/api`：Cloudflare Workers 上のAPI
- 値オブジェクトの表現方法（[ADR-0002](../adr/0002-値オブジェクトの表現方法.md)）

## 並び替え（ドラッグ&ドロップ）の実装方式

[ADR-0003](../adr/0003-並び替えドラッグ&ドロップの実装方式.md) も参照。試行して分かった落とし穴：

- HTML5標準のdrag-and-dropはタッチ操作に対応しないため不採用。Pointer Events APIで自前実装する必要がある
- 浮遊中のカード位置をReactのstateで管理すると、pointermoveのたびにリスト全体が再レンダーされてカクつく。位置はDOM要素へ直接styleを書き込み、Reactの再レンダーは「掴む/離す」「隣接行の切り替え」など離散的な瞬間だけに絞る
- 配列を毎フレームライブ並び替えする方式（View Transitions APIで他タスクをアニメーションさせる案）は「他のタスクも動いてしまう」という要件と食い違うため不採用。動くのは掴んだタスクと直下の1行だけに留める設計が正
