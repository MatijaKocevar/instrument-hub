from __future__ import annotations

import shutil
import subprocess
import time
from pathlib import Path
from typing import Any

from .git_ops import (
    GitError,
    commit_all,
    current_branch,
    ensure_clean_main,
    merge_to_main,
    return_to_main,
    start_branch,
)
from .log import log
from .program_brief import build_program_brief
from .program_config import ConfigError, ProgramConfig, ProgramSection, section_by_id
from .program_state import load_state, save_state, section_state, utc_now
from .schedule import DEFAULT_MARGIN_MINUTES, wait_for_offpeak
from .session import log_tail, parse_result, run_session


MAX_ATTEMPTS = 3
RETRY_BACKOFF = (60, 300, 900)
GATE_TIMEOUT = 1200
CHECKPOINT_PREFIX = "chore: checkpoint"


class ProgramRunner:
    def __init__(self, config: ProgramConfig) -> None:
        self.config = config

    def run(
        self,
        *,
        dry_run: bool,
        status_only: bool,
        max_sections: int,
        once: bool,
        from_id: str | None,
        retry_blocked: bool,
        ignore_schedule: bool,
        margin_minutes: int,
    ) -> int:
        if from_id is not None:
            section_by_id(self.config, from_id)

        state = load_state(self.config)

        if status_only:
            return self.status(state)
        if dry_run:
            return self.dry_run(state, from_id=from_id, retry_blocked=retry_blocked)

        return self.run_programme(
            state,
            max_sections=max_sections,
            once=once,
            from_id=from_id,
            retry_blocked=retry_blocked,
            ignore_schedule=ignore_schedule,
            margin_minutes=margin_minutes,
        )

    def status(self, state: dict[str, Any]) -> int:
        log(
            f"STATUS programme {self.config.programme_id} "
            f"({len(self.config.sections)} sections) plan={self._plan_display()}"
        )
        for section in self.config.sections:
            entry = section_state(state, section.id)
            commit = f" commit={entry['commit']}" if entry.get("commit") else ""
            attempts = entry.get("attempts", 0)
            log(
                f"{str(entry.get('status', 'pending')).upper():<12} {section.id} "
                f"{section.title} attempts={attempts}{commit}"
            )
        return 0

    def dry_run(
        self,
        state: dict[str, Any],
        *,
        from_id: str | None,
        retry_blocked: bool,
    ) -> int:
        log(
            f"DRY RUN programme {self.config.programme_id}: {self.config.title} "
            f"({len(self.config.sections)} sections)"
        )
        log(
            f"PLAN {self._plan_display()} base={self.config.base_branch} "
            f"model={self.config.model} agent={self.config.agent}"
        )
        gate_labels = ", ".join(step.label for step in self.config.gate) or "none"
        log(f"GATE {gate_labels}")
        log(f"WORK {self._work_display()}")

        planned = 0
        skipped = 0
        blocked: list[str] = []
        in_from = from_id is None
        for section in self.config.sections:
            entry = section_state(state, section.id)
            status = entry.get("status", "pending")

            if status == "done":
                log(
                    f"SKIP {section.id} done commit={entry.get('commit') or 'none'} "
                    f"— {section.title}"
                )
                skipped += 1
                continue

            if status == "blocked" and not retry_blocked:
                log(f"BLOCKED {section.id} — {section.title}")
                blocked.append(section.id)
                continue

            if not in_from and section.id != from_id:
                log(f"SKIP {section.id} before --from {from_id}")
                skipped += 1
                continue
            in_from = True

            prefix = "WOULD RETRY" if status == "blocked" else "WOULD RUN"
            log(
                f"{prefix} {section.id} — {section.title} "
                f"branch={section.branch} commit={section.commit!r}"
            )
            planned += 1

        if blocked:
            log(
                f"STOP blocked section(s): {', '.join(blocked)} "
                "(use --retry-blocked to run them again)"
            )
        log(
            f"DRY RUN summary: would run {planned} section(s), "
            f"skip {skipped}, blocked {len(blocked)}"
        )
        return 0

    def run_programme(
        self,
        state: dict[str, Any],
        *,
        max_sections: int,
        once: bool,
        from_id: str | None,
        retry_blocked: bool,
        ignore_schedule: bool,
        margin_minutes: int,
    ) -> int:
        if shutil.which("opencode") is None:
            log("ERROR opencode is not on PATH")
            return 2

        try:
            ensure_clean_main(self.config.repo, self.config.base_branch)
        except GitError as error:
            log(f"ERROR {error}")
            return 2

        if retry_blocked:
            for section in self.config.sections:
                entry = section_state(state, section.id)
                if entry.get("status") == "blocked":
                    entry.update(
                        status="pending",
                        attempts=0,
                        commit="",
                        summary="",
                        verification="",
                        reason="",
                        needed="",
                        updatedAt=utc_now(),
                    )

        blocked = [
            section.id
            for section in self.config.sections
            if section_state(state, section.id).get("status") == "blocked"
        ]
        if blocked:
            log(
                f"STOP blocked section(s): {', '.join(blocked)} "
                "(use --retry-blocked to run them again)"
            )
            return 2

        log(
            f"driver: programme={self.config.programme_id} repo={self.config.repo} "
            f"base={self.config.base_branch} model={self.config.model} "
            f"agent={self.config.agent}"
        )

        limit = 1 if once else max_sections
        sessions = 0
        in_from = from_id is None

        for section in self.config.sections:
            entry = section_state(state, section.id)
            status = entry.get("status", "pending")

            if status == "done":
                continue
            if status == "blocked":
                log(f"STOP {section.id} is blocked")
                return 2
            if not in_from and section.id != from_id:
                log(f"SKIP {section.id} before --from {from_id}")
                continue
            in_from = True

            if limit and sessions >= limit:
                log(f"STOP after {sessions} session(s) (limit)")
                return 0

            wait_for_offpeak(ignore=ignore_schedule, margin_minutes=margin_minutes)
            sessions += 1
            if not self._run_section(section, state):
                log(f"STOP section {section.id} did not complete")
                return 2

        log("FINISHED all sections done")
        return 0

    def _run_section(self, section: ProgramSection, state: dict[str, Any]) -> bool:
        entry = section_state(state, section.id)
        try:
            resumed = start_branch(
                self.config.repo, section.branch, self.config.base_branch
            )
        except GitError as error:
            log(f"ERROR could not start branch {section.branch}: {error}")
            return False

        entry.update(
            status="in_progress",
            branch=section.branch,
            commit="",
            summary="",
            verification="",
            reason="",
            needed="",
            updatedAt=utc_now(),
        )
        save_state(self.config, state)

        log(
            f"START {section.id} — {section.title} branch={section.branch}"
            f"{' (resumed existing branch)' if resumed else ''}"
        )

        prior_note = ""
        for attempt in range(1, MAX_ATTEMPTS + 1):
            entry["attempts"] = attempt
            entry["updatedAt"] = utc_now()
            save_state(self.config, state)

            brief_path = (
                self.config.work / "briefs" / f"{section.id}-attempt{attempt}.md"
            )
            result_path = self.config.work / "results" / f"{section.id}.result"
            log_path = self.config.work / "logs" / f"{section.id}-attempt{attempt}.log"
            brief_path.parent.mkdir(parents=True, exist_ok=True)
            brief_path.write_text(
                build_program_brief(
                    config=self.config,
                    section=section,
                    branch=section.branch,
                    result_path=result_path.resolve(),
                    attempt=attempt,
                    prior_note=prior_note,
                    state=state,
                )
            )

            rc, timed_out = run_session(
                repo=self.config.repo,
                model=self.config.model,
                agent=self.config.agent,
                serve_url=self.config.serve_url,
                title=f"{section.id} · {section.title}",
                brief_path=brief_path,
                result_path=result_path,
                log_path=log_path,
            )
            result = parse_result(result_path)

            if result is None:
                detail = log_tail(log_path)
                if timed_out:
                    prior_note = "session timed out and was killed"
                elif rc != 0:
                    prior_note = f"session crashed with rc={rc}: {detail}"
                else:
                    prior_note = f"session exited without a result file: {detail}"
                log(f"RETRY {section.id} attempt {attempt}: {prior_note}")
                if attempt < MAX_ATTEMPTS:
                    self._wait_before_retry(attempt)
                    continue
                self._finalize_blocked(
                    section,
                    state,
                    reason=prior_note,
                    needed=(
                        "Inspect the section log and branch, fix the issue, "
                        "then rerun with --retry-blocked"
                    ),
                )
                return False

            log(f"END {section.id} status={result.status} attempt={attempt} rc={rc}")

            if result.status == "done":
                verification = result.verification.strip()
                if "playwright" not in verification.lower():
                    prior_note = "session reported done without Playwright functional verification evidence"
                    log(f"RETRY {section.id} attempt {attempt}: {prior_note}")
                    if attempt < MAX_ATTEMPTS:
                        self._wait_before_retry(attempt)
                        continue
                    self._finalize_blocked(
                        section,
                        state,
                        reason=prior_note,
                        needed=(
                            "Rerun the section and actually test the functionality in the "
                            "running UI with Playwright MCP"
                        ),
                    )
                    return False

                gate_ok, gate_detail = self._run_gate(section, attempt)
                if not gate_ok:
                    prior_note = gate_detail
                    log(f"RETRY {section.id} attempt {attempt}: {prior_note}")
                    if attempt < MAX_ATTEMPTS:
                        self._wait_before_retry(attempt)
                        continue
                    self._finalize_blocked(
                        section,
                        state,
                        reason=prior_note,
                        needed="Fix the failing gate on the section branch and rerun",
                    )
                    return False

                entry.update(attempts=attempt)
                return self._finish_done(section, state, result)

            if result.status == "blocked":
                self._finalize_blocked(
                    section,
                    state,
                    reason=result.reason or "session reported blocked",
                    needed=result.needed
                    or "Review the section branch and requirements",
                    summary=result.summary,
                    verification=result.verification,
                )
                return False

            prior_note = result.reason or "session reported partial"
            log(f"RETRY {section.id} attempt {attempt}: {prior_note}")
            if attempt < MAX_ATTEMPTS:
                self._wait_before_retry(attempt)
                continue

            self._finalize_blocked(
                section,
                state,
                reason=prior_note,
                needed="Finish the remaining work from the section branch and rerun",
                summary=result.summary,
                verification=result.verification,
            )
            return False

        return False

    def _finish_done(
        self, section: ProgramSection, state: dict[str, Any], result: Any
    ) -> bool:
        entry = section_state(state, section.id)
        commit = ""
        try:
            commit = commit_all(self.config.repo, section.commit) or ""
            log(f"COMMIT {section.id} {commit or 'none'}")
            merge = merge_to_main(
                self.config.repo,
                section.branch,
                self.config.base_branch,
                section.id,
            )
        except GitError as error:
            entry.update(
                status="blocked",
                commit=commit,
                reason=f"git finalize failed: {error}",
                needed=f"Resolve branch {section.branch} manually",
                updatedAt=utc_now(),
            )
            save_state(self.config, state)
            log(f"ON HOLD {section.id}: {entry['reason']}")
            return False

        if not merge.merged:
            entry.update(
                status="blocked",
                commit=commit or entry.get("commit", ""),
                reason=f"merge to {self.config.base_branch} failed: {merge.error}",
                needed=f"Resolve branch {section.branch} and merge it manually",
                updatedAt=utc_now(),
            )
            save_state(self.config, state)
            log(f"ON HOLD {section.id}: {entry['reason']}")
            return False

        final_commit = merge.commit or commit
        entry.update(
            status="done",
            commit=final_commit,
            summary=result.summary or "Session reported done without a summary.",
            verification=result.verification or "",
            reason="",
            needed="",
            updatedAt=utc_now(),
        )
        save_state(self.config, state)
        log(f"DONE {section.id} commit={final_commit or 'none'}")
        return True

    def _finalize_blocked(
        self,
        section: ProgramSection,
        state: dict[str, Any],
        *,
        reason: str,
        needed: str,
        summary: str = "",
        verification: str = "",
    ) -> None:
        entry = section_state(state, section.id)
        commit = ""
        try:
            if current_branch(self.config.repo) == section.branch:
                message = f"{CHECKPOINT_PREFIX} {self.config.programme_id} {section.id.lower()}"
                commit = commit_all(self.config.repo, message) or ""
                log(f"CHECKPOINT {section.id} {commit or 'none'}")
        except GitError as error:
            log(f"WARN could not checkpoint {section.branch}: {error}")

        try:
            return_to_main(self.config.repo, self.config.base_branch)
        except GitError as error:
            log(f"WARN could not return to {self.config.base_branch}: {error}")

        entry.update(
            status="blocked",
            attempts=entry.get("attempts", 0),
            branch=section.branch,
            commit=commit or entry.get("commit", ""),
            summary=summary,
            verification=verification,
            reason=reason,
            needed=needed,
            updatedAt=utc_now(),
        )
        save_state(self.config, state)
        log(f"ON HOLD {section.id}: {reason}")

    def _run_gate(self, section: ProgramSection, attempt: int) -> tuple[bool, str]:
        log_dir = self.config.work / "logs" / "gates"
        log_dir.mkdir(parents=True, exist_ok=True)
        gate_log = log_dir / f"{section.id}-attempt{attempt}.log"
        chunks: list[str] = []

        for step in self.config.gate:
            command = list(step.command)
            log(f"GATE {section.id} {step.label}: {' '.join(command)}")
            try:
                completed = subprocess.run(
                    command,
                    cwd=str(self.config.repo),
                    stdout=subprocess.PIPE,
                    stderr=subprocess.STDOUT,
                    text=True,
                    timeout=GATE_TIMEOUT,
                    check=False,
                )
            except FileNotFoundError:
                return False, f"gate {step.label}: command not found: {command[0]}"
            except subprocess.TimeoutExpired as error:
                output = error.output or ""
                if isinstance(output, bytes):
                    output = output.decode(errors="replace")
                chunks.append(f"$ {' '.join(command)}\n{output}\n[TIMEOUT]\n")
                gate_log.write_text("\n".join(chunks))
                return False, f"gate {step.label} timed out after {GATE_TIMEOUT}s"

            chunks.append(
                f"$ {' '.join(command)}\n{completed.stdout or ''}\n"
                f"[exit {completed.returncode}]\n"
            )
            if completed.returncode != 0:
                gate_log.write_text("\n".join(chunks))
                tail = " ".join((completed.stdout or "").splitlines()[-6:])
                return (
                    False,
                    f"gate {step.label} failed (exit {completed.returncode}): {tail[:300]}",
                )

        gate_log.write_text("\n".join(chunks))
        log(f"GATE {section.id} ok")
        return True, "ok"

    def _wait_before_retry(self, attempt: int) -> None:
        delay = RETRY_BACKOFF[min(attempt - 1, len(RETRY_BACKOFF) - 1)]
        log(f"WAIT retry backoff {delay}s")
        time.sleep(delay)

    def _plan_display(self) -> str:
        return self._relative(self.config.plan_path)

    def _work_display(self) -> str:
        return self._relative(self.config.work)

    def _relative(self, path: Path) -> str:
        try:
            return str(path.resolve().relative_to(self.config.repo.resolve()))
        except ValueError:
            return str(path)
