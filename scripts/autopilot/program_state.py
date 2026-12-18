from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .program_config import ProgramConfig


STATE_VERSION = 1


def utc_now() -> str:
    return f"{datetime.now(timezone.utc):%Y-%m-%dT%H:%M:%SZ}"


def _default_section() -> dict[str, Any]:
    return {
        "status": "pending",
        "attempts": 0,
        "branch": "",
        "commit": "",
        "summary": "",
        "verification": "",
        "reason": "",
        "needed": "",
        "updatedAt": "",
    }


def empty_state(config: ProgramConfig) -> dict[str, Any]:
    return {
        "version": STATE_VERSION,
        "program": config.programme_id,
        "title": config.title,
        "plan": _display_path(config.repo, config.plan_path),
        "baseBranch": config.base_branch,
        "sections": {section.id: _default_section() for section in config.sections},
    }


def load_state(config: ProgramConfig) -> dict[str, Any]:
    state = empty_state(config)
    path = config.work / "state.json"
    if not path.exists():
        return state

    try:
        loaded = json.loads(path.read_text())
    except json.JSONDecodeError as error:
        raise RuntimeError(f"invalid state file {path}: {error}") from error

    if not isinstance(loaded, dict) or not isinstance(loaded.get("sections"), dict):
        raise RuntimeError(f"invalid state file {path}")

    for section in config.sections:
        stored = loaded["sections"].get(section.id)
        if isinstance(stored, dict):
            entry = _default_section()
            entry.update(stored)
            state["sections"][section.id] = entry

    state["plan"] = _display_path(config.repo, config.plan_path)
    state["baseBranch"] = config.base_branch
    return state


def save_state(config: ProgramConfig, state: dict[str, Any]) -> None:
    config.work.mkdir(parents=True, exist_ok=True)
    path = config.work / "state.json"
    temp = path.with_suffix(".json.tmp")
    temp.write_text(json.dumps(state, indent=2, sort_keys=True) + "\n")
    temp.replace(path)
    write_progress(config, state)


def section_state(state: dict[str, Any], section_id: str) -> dict[str, Any]:
    return state["sections"][section_id]


def _display_path(repo: Path, path: Path) -> str:
    try:
        return str(path.resolve().relative_to(repo.resolve()))
    except ValueError:
        return str(path)


def _one_line(value: str, limit: int) -> str:
    text = " ".join(str(value).split())
    if len(text) <= limit:
        return text
    return text[: limit - 3].rstrip() + "..."


def write_progress(config: ProgramConfig, state: dict[str, Any]) -> None:
    lines = [
        f"# {config.title} — programme progress",
        "",
        f"- Programme: `{config.programme_id}`",
        f"- Plan: `{_display_path(config.repo, config.plan_path)}`",
        f"- Architecture contract: `{_display_path(config.repo, config.plan_doc)}`",
        f"- Base branch: `{config.base_branch}`",
        f"- Updated: {utc_now()}",
        "",
        "## Sections",
        "",
    ]

    for section in config.sections:
        entry = section_state(state, section.id)
        status = entry.get("status", "pending")
        commit = entry.get("commit", "")
        line = f"- **{section.id}** — {section.title}: **{status}**"
        if entry.get("attempts"):
            line += f" · attempt {entry['attempts']}"
        if commit:
            line += f" · commit `{commit}`"
        lines.append(line)

        if status in {"done", "blocked"}:
            if entry.get("summary"):
                lines.append(f"  - Summary: {_one_line(entry['summary'], 600)}")
            if entry.get("verification"):
                lines.append(
                    f"  - Verification: {_one_line(entry['verification'], 600)}"
                )
            if entry.get("reason"):
                lines.append(f"  - Reason: {_one_line(entry['reason'], 500)}")
            if entry.get("needed"):
                lines.append(f"  - Needed: {_one_line(entry['needed'], 500)}")

    lines.append("")
    progress_path = config.work / "progress.md"
    progress_path.write_text("\n".join(lines))


def progress_text(config: ProgramConfig) -> str:
    path = config.work / "progress.md"
    if not path.exists():
        return "No previous sections have completed yet."
    return path.read_text().strip()


def require_state_dir(config: ProgramConfig) -> None:
    config.work.mkdir(parents=True, exist_ok=True)
