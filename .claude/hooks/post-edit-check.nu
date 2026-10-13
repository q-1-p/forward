#!/usr/bin/env -S nu --stdin
# Claude Code adapter: hook JSON を受け、本体 (.agents/hooks/post-edit-check.nu) に委譲する。
# Claude 依存の入出力形式 (stdin JSON / {decision: "block"} / CLAUDE_PROJECT_DIR) はここに閉じ込める。

def main [] {
  let payload = ($in | from json)
  let file = ($payload | get -o tool_input.file_path | default "")
  if ($file | is-empty) { return }

  let root = ($env.CLAUDE_PROJECT_DIR? | default ".")
  cd $root
  let r = (^nu ([$root ".agents/hooks/post-edit-check.nu"] | path join) $file | complete)
  if $r.exit_code != 0 {
    {decision: "block", reason: ($r.stdout + $r.stderr)} | to json
  }
}
