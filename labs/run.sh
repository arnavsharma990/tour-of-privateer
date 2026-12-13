#!/usr/bin/env bash
# Run the demo plugin against the local lab target.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export PATH="${PVTR_BIN:-$HOME/.local/bin}:$PATH"

args=()
if [[ -n "${PVTR_BINARIES_PATH:-}" ]]; then
  args+=(-b "$PVTR_BINARIES_PATH")
fi

exec pvtr "${args[@]}" run -c "$root/labs/config.yml" --target lab -l "${LOG_LEVEL:-info}"
