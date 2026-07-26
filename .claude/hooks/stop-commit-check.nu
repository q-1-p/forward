#!/usr/bin/env -S nu --stdin
# 応答終了時に未コミットの変更が残っていたらコミットを促す。

def main [] {
  let payload = ($in | from json)

  # 促した直後の応答では再度ブロックしない（無限ループ防止）
  if ($payload | get -o stop_hook_active | default false) { return }

  cd ($env.CLAUDE_PROJECT_DIR? | default ".")
  if (git rev-parse --git-dir | complete | get exit_code) != 0 { return }

  let changes = (git status --porcelain | complete | get stdout | str trim --right)
  if ($changes | is-empty) { return }

  {
    decision: "block",
    reason: $"未コミットの変更あり:\n($changes)\n\n実装が完了しているならコミットすること（mainなら先にブランチを切る）。作業途中・ユーザーがコミットを望まない場合は、その理由を一言述べて終了してよい。"
  } | to json
}
