#!/usr/bin/env bash
# Build and install the demo plugin, and make sure pvtr is available.
#
# Optional environment:
#   PVTR_BIN             directory to install/look for the pvtr binary
#   PVTR_BINARIES_PATH   plugin directory (passed to pvtr as -b)
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
bin="${PVTR_BIN:-$HOME/.local/bin}"
export PATH="$bin:$PATH"

if ! command -v pvtr >/dev/null 2>&1; then
  echo "Installing pvtr v0.25.0 into $bin"
  mkdir -p "$bin"
  GOBIN="$bin" go install github.com/privateerproj/pvtr@v0.25.0
fi

echo "pvtr $(pvtr version)"

cd "$root/examples/demo-plugin"
go build -o demo .

args=()
if [[ -n "${PVTR_BINARIES_PATH:-}" ]]; then
  args+=(-b "$PVTR_BINARIES_PATH")
fi
pvtr "${args[@]}" install --local ./demo

echo
echo "Lab ready."
echo "  terminal 1: labs/start-target.sh"
echo "  terminal 2: labs/run.sh"
