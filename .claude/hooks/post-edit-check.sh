#!/usr/bin/env bash
set -uo pipefail

file=$(jq -r '.tool_input.file_path // empty')
[ -z "$file" ] && exit 0

case "$file" in
  *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs|*.json) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

report=""

biome_out=$(bunx biome check --write "$file" 2>&1)
if [ $? -ne 0 ]; then
  report="${report}## biome check --write ${file}
${biome_out}

"
fi

dir=$(dirname "$file")
pkg=""
while [ "$dir" != "." ] && [ "$dir" != "/" ]; do
  if [ -f "$dir/tsconfig.json" ]; then
    pkg="$dir"
    break
  fi
  dir=$(dirname "$dir")
done

if [ -n "$pkg" ]; then
  tsc_out=$(bunx tsc -b "$pkg" 2>&1)
  if [ $? -ne 0 ]; then
    report="${report}## tsc -b ${pkg}
${tsc_out}
"
  fi
fi

if [ -n "$report" ]; then
  jq -n --arg reason "$report" '{decision:"block", reason:$reason}'
fi
exit 0
