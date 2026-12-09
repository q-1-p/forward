#!/usr/bin/env zsh

# Portable hook body: <file> を biome + tsc で検査する。
# 使い方: zsh post-edit-check.sh <file>
# 問題があればレポートを stdout に出し exit 1、問題なければ無言で exit 0。

emulate -R zsh
setopt pipe_fail

file=${1:a}
case ${file:e} in
  (ts|tsx|js|jsx|mjs|cjs|json) ;;
  (*) exit 0 ;;
esac
[[ -f $file ]] || exit 0

if top=$(git rev-parse --show-toplevel 2>/dev/null); then
  cd -- $top || exit 0
fi

failed=0
if ! out=$(bunx biome check --write $file 2>&1); then
  printf '## biome check --write %s\n%s\n\n' "$file" "$out"
  failed=1
fi

dir=${file:h}
pkg=
while [[ -n $dir && $dir != . && $dir != / ]]; do
  if [[ -f $dir/tsconfig.json ]]; then
    pkg=$dir
    break
  fi
  dir=${dir:h}
done

if [[ -n $pkg ]]; then
  if ! out=$(bunx tsc -b $pkg 2>&1); then
    printf '## tsc -b %s\n%s\n' "$pkg" "$out"
    failed=1
  fi
fi

(( failed )) && exit 1
exit 0
