#!/usr/bin/env nu

# Portable hook body: <file> を biome + tsc で検査する。
# 使い方: nu post-edit-check.nu <file>
# 問題があればレポートを stdout に出し exit 1、問題なければ無言で exit 0。

def main [file: string] {
  let ext = ($file | path parse | get extension)
  if $ext not-in [ts tsx js jsx mjs cjs json] { return }
  if not ($file | path exists) { return }

  let top = (git rev-parse --show-toplevel | complete)
  if $top.exit_code == 0 {
    cd ($top.stdout | str trim)
  }

  mut failed = false

  let biome = (bunx biome check --write $file | complete)
  if $biome.exit_code != 0 {
    print $"## biome check --write ($file)\n($biome.stdout)($biome.stderr)\n"
    $failed = true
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
      print $"## tsc -b ($pkg)\n($tsc.stdout)($tsc.stderr)"
      $failed = true
    }
  }

  if $failed { exit 1 }
}
