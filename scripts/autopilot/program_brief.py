from __future__ import annotations

from pathlib import Path
from typing import Any

from .program_config import ProgramConfig, ProgramSection
from .program_state import progress_text


def _display_path(repo: Path, path: Path) -> str:
    try:
        return str(path.resolve().relative_to(repo.resolve()))
    except ValueError:
        return str(path)


def build_program_brief(
    *,
    config: ProgramConfig,
    section: ProgramSection,
    branch: str,
    result_path: Path,
    attempt: int,
    prior_note: str,
    state: dict[str, Any],
) -> str:
    brief_text = section.brief_path.read_text().strip()
    progress = progress_text(config)
    plan_doc = _display_path(config.repo, config.plan_doc)
    gate_lines = ", ".join(step.label for step in config.gate) or "none"

    lines = [
        f"# Autopilot section {section.id}: {section.title}",
        "",
        f"- Repository: {config.repo}",
        f"- Programme: {config.programme_id} — {config.title}",
        f"- Architecture plan: {plan_doc}",
        f"- Section brief: {_display_path(config.repo, section.brief_path)}",
        f"- Branch: {branch}",
        f"- Attempt: {attempt}",
        "",
        "This is a single-section session. Do only this section. Do not start the next section.",
        "You are already on the section branch. Do not create, switch, merge, rebase or delete branches.",
        "Do not run git push. Do not commit unless the task truly cannot proceed without a checkpoint;",
        "the autopilot driver owns commits, merges, git checkpointing and programme state.",
        "Do not modify `plans/recording-playback/sections.json`, `.autopilot/` state, or the driver scripts.",
        "",
        "## Rules",
        "",
        "1. Read `AGENTS.md`, the architecture plan, and your section brief before editing.",
        "2. Follow AGENTS.md and the locked decisions. Keep files small and split by responsibility.",
        "3. Testing is disabled: do not create test files, test targets, test runners, snapshot",
        "   harnesses, test tooling, or test instructions. Verify by building the app and using it.",
        "4. Build only affected targets with an explicit --target. Never run a default/all build.",
        "   Incremental app rebuilds must stay under one minute; stop and fix the build graph if not.",
        "5. Restart the running app detached once the change is ready (scripts/dev.sh or equivalent)",
        "   and leave it running for the developer. Prefer reusing the running dev app when possible.",
        "6. Functional verification with Playwright is mandatory: after implementing, use Playwright",
        "   MCP to open the running app and actually use the new/changed functionality like a user",
        "   (click controls, type/drag/seek values, navigate flows) against the running engine.",
        "   Build, typecheck, API and curl checks are supporting evidence only and do not replace",
        "   live UI interaction. Also exercise an important error/empty/blocked state where relevant.",
        "   Record exact Playwright actions and observed outcomes in VERIFICATION.",
        "7. Do not create test files, test targets, test runners, snapshot harnesses or test tooling.",
        "   Keep verification artifacts and screenshots outside the repo under /tmp/opencode.",
        "8. Do not claim audio, MIDI hardware, Launchpad or phone bridge verification you did not do.",
        "   Report exact limits honestly in the result file.",
        "9. Keep changes scoped to this section. If blocked, write blocked and stop.",
        "",
        "## Driver gate after you report done",
        "",
        f"The driver will run these gates before committing/merging: {gate_lines}.",
        "Your own verification must still build, run the app, and record live Playwright",
        "functional evidence (what you opened, clicked, typed, dragged and observed).",
        "Do not leave dirty build artifacts or unrelated files in the repository.",
        "",
        "## Architecture plan",
        "",
        f"Read the full plan at `{plan_doc}`; the section brief below has the exact scope.",
        "",
        "## Section brief",
        "",
        brief_text,
        "",
        "## Programme progress and handoff",
        "",
        progress,
        "",
    ]

    if attempt > 1:
        lines += [
            "## Attempt history",
            "",
            f"This is attempt {attempt}. The previous attempt did not finish: {prior_note}",
            "Nothing was reverted. Inspect `git status` and `git diff`, verify the existing",
            "work, then finish it instead of starting over unless the tree is wrong.",
            "",
        ]

    lines += [
        "## Result file",
        "",
        f"Write the result to: {result_path}",
        "",
        "Use exactly one of these formats:",
        "",
        "STATUS: done",
        "SUMMARY: one or two lines about what changed",
        "VERIFICATION: exact Playwright actions/outcomes against the running app, plus build/API checks",
        "",
        "STATUS: blocked",
        "REASON: what stopped you",
        "NEEDED: what a human must do",
        "",
        "STATUS: partial",
        "REASON: how far you got and what remains",
        "",
        "Never ask questions. If you cannot finish, write blocked or partial and stop.",
    ]

    return "\n".join(lines) + "\n"
