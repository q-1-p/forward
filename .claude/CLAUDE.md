# CLAUDE.md

## ドキュメント

- `docs/memory-bank/` — プロジェクトの前提と現状。作業開始時に `projectbrief.md` → `activeContext.md` → `progress.md` を読む
- `docs/adr/` — 設計判断の記録（連番・日本語ファイル名）
- `docs/superpowers/plans/`, `docs/superpowers/specs/` — 機能単位の計画と設計仕様（`YYYY-MM-DD-<機能名>.md`）
- `.claude/rules/` — コーディング規約。frontmatter の `paths` に一致するファイルを触るとき従う

### 追記のタイミング

- 構成・技術選定・実装方式を決めた → `docs/adr/` に新規 ADR（次番号は既存の最大+1）。要約を `docs/memory-bank/systemPatterns.md` に1行追記
- 機能を実装・変更した → `docs/memory-bank/progress.md` と `activeContext.md` を更新
- 前提・スコープが変わった → `docs/memory-bank/projectbrief.md` または `productContext.md`
- 依存・ツールチェーンを変えた → `docs/memory-bank/techContext.md`

既存ドキュメントと矛盾する変更を入れたら、コードと同じコミットでドキュメントも直す。

## ワークツリー

ワークツリーを自動作成しない。同じブランチを別セッションが編集中で衝突する場合のみ作成する。
それ以外は現在の作業ディレクトリで直接作業する。

## 作業完了時

作業が完了したら、コミットして main にマージし、origin へ push するまで完了させる。
ユーザーの追加指示を待たない。
