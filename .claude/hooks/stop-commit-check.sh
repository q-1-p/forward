#!/usr/bin/env bash
# 応答終了時に未コミットの変更が残っていたらコミットを促す。
set -uo pipefail

input=$(cat)

# 促した直後の応答では再度ブロックしない（無限ループ防止）
if [ "$(printf '%s' "$input" | jq -r '.stop_hook_active // false')" = "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

changes=$(git status --porcelain 2>/dev/null)
[ -z "$changes" ] && exit 0

jq -n --arg files "$changes" '{
  decision: "block",
  reason: ("未コミットの変更あり:\n" + $files + "\n\n実装が完了しているならコミットすること（mainなら先にブランチを切る）。作業途中・ユーザーがコミットを望まない場合は、その理由を一言述べて終了してよい。")
}'
