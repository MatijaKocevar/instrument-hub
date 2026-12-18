#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ " $* " == *" --dry-run "* || " $* " == *" --status "* || " $* " == *" --help "* || " $* " == *" -h "* ]]; then
    exec python3 scripts/feature_autopilot.py "$@"
fi

mkdir -p .autopilot

if [[ -f .autopilot/feature-autopilot.launcher.pid ]]; then
    pid="$(cat .autopilot/feature-autopilot.launcher.pid 2>/dev/null || true)"
    if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
        echo "feature autopilot already running with pid $pid"
        exit 0
    fi
fi

setsid python3 scripts/feature_autopilot.py "$@" >> .autopilot/feature-autopilot.log 2>&1 < /dev/null &
pid=$!
echo "$pid" > .autopilot/feature-autopilot.launcher.pid
echo "feature autopilot started with pid $pid"
echo "log: $ROOT/.autopilot/feature-autopilot.log"
