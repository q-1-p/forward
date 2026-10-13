#!/usr/bin/env -S nu --stdin
# Claude Code adapter: Stop hook JSON を受け、本体 (.agents/hooks/stop-commit-check.nu) に委譲する。
# stop_hook_active による無限ループ防止と {decision: "block"} 形式は Claude 依存のためここに残す。

def main [] {
  let payload = ($in | from json)

  # 促した直後の応答では再度ブロックしない（無限ループ防止）
  if ($payload | get -o stop_hook_active | default false) { return }

  let root = ($env.CLAUDE_PROJECT_DIR? | default ".")
  cd $root
  let r = (^nu ([$root ".agents/hooks/stop-commit-check.nu"] | path join) | complete)
  if $r.exit_code != 0 {
    {
      decision: "block",
      reason: $"(([$r.stdout $r.stderr] | str join) | str trim --right)\n\n実装が完了しているならコミットすること（mainなら先にブランチを切る）。作業途中・ユーザーがコミットを望まない場合は、その理由を一言述べて終了してよい。"
    } | to json
  }
}
