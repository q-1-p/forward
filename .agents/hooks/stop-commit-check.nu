#!/usr/bin/env nu

# Portable hook body: 未コミットの変更が残っていたら一覧を stdout に出し exit 1。
# 使い方: nu stop-commit-check.nu
# 変更がなければ無言で exit 0。git リポジトリ外では何もしない。

def main [] {
  if (git rev-parse --git-dir | complete | get exit_code) != 0 { return }

  let changes = (git status --porcelain | complete | get stdout | str trim --right)
  if ($changes | is-empty) { return }

  print $"未コミットの変更あり:\n($changes)"
  exit 1
}
