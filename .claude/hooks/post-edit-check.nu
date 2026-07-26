#!/usr/bin/env -S nu --stdin

def main [] {
  let payload = ($in | from json)
  let file = ($payload | get -o tool_input.file_path | default "")
  if ($file | is-empty) { return }

  let ext = ($file | path parse | get extension)
  if $ext not-in [ts tsx js jsx mjs cjs json] { return }
  if not ($file | path exists) { return }

  cd ($env.CLAUDE_PROJECT_DIR? | default ".")

  mut report = ""

  let biome = (bunx biome check --write $file | complete)
  if $biome.exit_code != 0 {
    $report += $"## biome check --write ($file)\n($biome.stdout)($biome.stderr)\n\n"
  }

  mut dir = ($file | path dirname)
  mut pkg = ""
  while $dir not-in ["" "." "/"] {
    if ($dir | path join "tsconfig.json" | path exists) {
      $pkg = $dir
      break
    }
    $dir = ($dir | path dirname)
  }

  if ($pkg | is-not-empty) {
    let tsc = (bunx tsc -b $pkg | complete)
    if $tsc.exit_code != 0 {
      $report += $"## tsc -b ($pkg)\n($tsc.stdout)($tsc.stderr)\n"
    }
  }

  if ($report | is-not-empty) {
    {decision: "block", reason: $report} | to json
  }
}
