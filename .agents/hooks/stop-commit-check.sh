#!/usr/bin/env zsh

# Portable hook body: 未コミットの変更が残っていたら一覧を stdout に出し exit 1。
# 使い方: zsh stop-commit-check.sh
# 変更がなければ無言で exit 0。git リポジトリ外では何もしない。

emulate -R zsh

git rev-parse --git-dir >/dev/null 2>&1 || exit 0

changes=$(git status --porcelain 2>/dev/null)
[[ -n $changes ]] || exit 0

printf '未コミットの変更あり:\n%s\n' "$changes"
exit 1
