# CLAUDE.md

## ドキュメント

- `docs/memory-bank/` — プロジェクトの前提。`projectbrief.md`（何を作るか）／`productContext.md`（要件・UI方針）／`systemPatterns.md`（実装方針）／`techContext.md`（技術選定の理由）／`activeContext.md`（次に詰める事項）
- `docs/adr/` — 設計判断の記録（連番・日本語ファイル名）
- `docs/superpowers/plans/`, `docs/superpowers/specs/` — 機能単位の計画と設計仕様（`YYYY-MM-DD-<機能名>.md`）
- `.claude/rules/` — コーディング規約。frontmatter の `paths` に一致するファイルを触るとき従う

### 追記のタイミング

- 構成・技術選定・実装方式を決めた → `docs/adr/` に新規 ADR（次番号は既存の最大+1）。要約を `systemPatterns.md` に1行追記
- 要件・スコープが変わった → `projectbrief.md` または `productContext.md`
- 依存・ツールチェーンを変えた → `techContext.md`
- 次にやることが決まった／片付いた → `activeContext.md`

**実装状況（何が実装済みか）はドキュメントに書かない。** コードと `git log` を正とし、docs には「なぜそうしたか」だけを残す。
ドキュメントと矛盾するコード変更を入れたら、同じコミットでドキュメントも直す。

## ワークツリー

ワークツリーを自動作成しない。同じブランチを別セッションが編集中で衝突する場合のみ作成する。
それ以外は現在の作業ディレクトリで直接作業する。

## 作業完了時

作業が完了したら、コミットして main にマージし、origin へ push するまで完了させる。
ユーザーの追加指示を待たない。
