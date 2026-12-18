#!/usr/bin/env python3

from __future__ import annotations

import argparse
import os
import signal
import sys
from pathlib import Path

from autopilot.git_ops import GitError
from autopilot.log import configure, log
from autopilot.program_config import ConfigError, load_program_config
from autopilot.program_runner import ProgramRunner
from autopilot.runner import AutopilotLock
from autopilot.schedule import DEFAULT_MARGIN_MINUTES
from autopilot.session import stop_active_session


DEFAULT_PLAN = "plans/recording-playback/sections.json"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Instrument Hub section/plan feature autopilot"
    )
    parser.add_argument(
        "--repo", type=Path, default=Path(__file__).resolve().parent.parent
    )
    parser.add_argument("--plan", default=DEFAULT_PLAN, help="plan manifest JSON")
    parser.add_argument(
        "--dry-run", action="store_true", help="show what would run and exit"
    )
    parser.add_argument(
        "--status", action="store_true", help="show recorded programme status and exit"
    )
    parser.add_argument("--once", action="store_true", help="run at most one section")
    parser.add_argument("--max-sections", type=int, default=0)
    parser.add_argument("--from", dest="from_section", default=None)
    parser.add_argument(
        "--retry-blocked",
        action="store_true",
        help="reset blocked sections to pending before running",
    )
    parser.add_argument(
        "--ignore-schedule", action="store_true", help="run outside off-peak hours"
    )
    parser.add_argument(
        "--offpeak-margin-min",
        type=int,
        default=DEFAULT_MARGIN_MINUTES,
        help="do not start within this many minutes of a peak block",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    repo = args.repo.resolve()
    plan_path = Path(args.plan)
    if not plan_path.is_absolute():
        plan_path = repo / plan_path

    try:
        config = load_program_config(repo=repo, plan_path=plan_path)
    except ConfigError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2

    if not args.dry_run and not args.status:
        configure(config.work / "autopilot.log")

    lock = AutopilotLock(config.work / "autopilot.lock")
    if not args.dry_run and not args.status:
        try:
            lock.acquire()
        except RuntimeError as error:
            log(f"ERROR {error}")
            return 2

    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, stop_active_session)

    runner = ProgramRunner(config)
    try:
        return runner.run(
            dry_run=args.dry_run,
            status_only=args.status,
            max_sections=max(0, args.max_sections),
            once=args.once,
            from_id=args.from_section,
            retry_blocked=args.retry_blocked,
            ignore_schedule=args.ignore_schedule,
            margin_minutes=max(0, args.offpeak_margin_min),
        )
    except (ConfigError, GitError, RuntimeError) as error:
        log(f"ERROR {error}")
        return 2
    except OSError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    finally:
        if not args.dry_run and not args.status:
            lock.release()


if __name__ == "__main__":
    sys.exit(main())
