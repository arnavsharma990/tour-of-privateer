#!/usr/bin/env bash
# Start the local lab target. Extra flags go to the Go program, for example:
#   labs/start-target.sh -hsts=false
#   labs/start-target.sh -server="lab/1.0"
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/target"
exec go run . "$@"
