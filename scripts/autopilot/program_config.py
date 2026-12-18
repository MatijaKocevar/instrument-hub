from __future__ import annotations

import json
import os
import re
from dataclasses import dataclass
from pathlib import Path


DEFAULT_MODEL = "deepseek/deepseek-flash#max"
DEFAULT_AGENT = "build"
DEFAULT_BASE_BRANCH = "main"
DEFAULT_PLAN = "plans/recording-playback/sections.json"
SECTION_ID_PATTERN = re.compile(r"^S\d+$")
COMMIT_PATTERN = re.compile(
    r"^(feat|fix|perf|refactor|test|docs|chore|build|ci|style|revert)"
    r"\([a-z0-9-]+\): [a-z][^\n]*$"
)


class ConfigError(RuntimeError):
    pass


@dataclass(frozen=True)
class GateStep:
    label: str
    command: tuple[str, ...]


@dataclass(frozen=True)
class ProgramSection:
    id: str
    slug: str
    title: str
    brief_path: Path
    commit: str
    depends_on: tuple[str, ...]
    branch: str


@dataclass(frozen=True)
class ProgramConfig:
    repo: Path
    plan_path: Path
    plan_doc: Path
    programme_id: str
    title: str
    base_branch: str
    work: Path
    model: str
    agent: str
    serve_url: str
    gate: tuple[GateStep, ...]
    sections: tuple[ProgramSection, ...]


def _model() -> str:
    model = os.environ.get("IH_MODEL", DEFAULT_MODEL)
    if "pro" in model.lower():
        raise ConfigError(
            "IH_MODEL must not use a Pro model; use deepseek/deepseek-flash#max"
        )
    return model


def _branch_name(programme_id: str, section: dict) -> str:
    return f"task/{programme_id}-{section['id'].lower()}-{section['slug']}"


def _load_gate(manifest: dict) -> list[GateStep]:
    raw = manifest.get("gate", [])
    if not isinstance(raw, list):
        raise ConfigError("manifest gate must be a list")

    gate: list[GateStep] = []
    for index, item in enumerate(raw):
        if not isinstance(item, dict):
            raise ConfigError(f"gate[{index}] must be an object")

        label = item.get("label")
        command = item.get("command")
        if not isinstance(label, str) or not label.strip():
            raise ConfigError(f"gate[{index}].label is required")
        if (
            not isinstance(command, list)
            or not command
            or not all(isinstance(part, str) and part for part in command)
        ):
            raise ConfigError(f"gate[{index}].command must be a non-empty string list")

        gate.append(GateStep(label=label.strip(), command=tuple(command)))
    return gate


def _load_sections(
    manifest: dict, manifest_dir: Path, programme_id: str
) -> list[ProgramSection]:
    raw = manifest.get("sections")
    if not isinstance(raw, list) or not raw:
        raise ConfigError("manifest sections must be a non-empty list")

    sections: list[ProgramSection] = []
    seen: set[str] = set()
    ids_so_far: set[str] = set()

    for index, item in enumerate(raw):
        if not isinstance(item, dict):
            raise ConfigError(f"sections[{index}] must be an object")

        section_id = item.get("id")
        slug = item.get("slug")
        title = item.get("title")
        brief = item.get("brief")
        commit = item.get("commit")
        depends_on = item.get("dependsOn", [])

        if not isinstance(section_id, str) or not SECTION_ID_PATTERN.match(section_id):
            raise ConfigError(f"sections[{index}].id must look like S01")
        if section_id in seen:
            raise ConfigError(f"duplicate section id {section_id}")
        if not isinstance(slug, str) or not re.fullmatch(r"[a-z0-9][a-z0-9-]*", slug):
            raise ConfigError(f"{section_id}: slug must be lowercase kebab-case")
        if not isinstance(title, str) or not title.strip():
            raise ConfigError(f"{section_id}: title is required")
        if not isinstance(brief, str) or not brief.strip():
            raise ConfigError(f"{section_id}: brief is required")
        if not isinstance(commit, str) or not COMMIT_PATTERN.match(commit):
            raise ConfigError(f"{section_id}: commit must be a Conventional Commit")
        if len(commit) >= 72:
            raise ConfigError(f"{section_id}: commit subject must be under 72 chars")
        if not isinstance(depends_on, list) or not all(
            isinstance(dep, str) for dep in depends_on
        ):
            raise ConfigError(f"{section_id}: dependsOn must be a string list")

        for dependency in depends_on:
            if dependency not in ids_so_far:
                raise ConfigError(
                    f"{section_id}: dependency {dependency} must appear earlier"
                )

        brief_path = (manifest_dir / brief).resolve()
        if not brief_path.exists():
            raise ConfigError(f"{section_id}: brief file not found: {brief_path}")

        sections.append(
            ProgramSection(
                id=section_id,
                slug=slug,
                title=title.strip(),
                brief_path=brief_path,
                commit=commit,
                depends_on=tuple(depends_on),
                branch=_branch_name(programme_id, item),
            )
        )
        seen.add(section_id)
        ids_so_far.add(section_id)

    return sections


def load_program_config(*, repo: Path, plan_path: Path) -> ProgramConfig:
    repo = repo.resolve()
    plan_path = plan_path if plan_path.is_absolute() else repo / plan_path
    plan_path = plan_path.resolve()

    if not plan_path.exists():
        raise ConfigError(f"plan manifest not found: {plan_path}")

    try:
        manifest = json.loads(plan_path.read_text())
    except json.JSONDecodeError as error:
        raise ConfigError(f"invalid plan manifest JSON: {error}") from error

    if not isinstance(manifest, dict):
        raise ConfigError("plan manifest must be a JSON object")

    programme_id = manifest.get("id")
    title = manifest.get("title")
    plan_doc = manifest.get("plan")
    base_branch = manifest.get("baseBranch", DEFAULT_BASE_BRANCH)

    if not isinstance(programme_id, str) or not re.fullmatch(
        r"[a-z0-9][a-z0-9-]*", programme_id
    ):
        raise ConfigError("manifest id must be lowercase kebab-case")
    if not isinstance(title, str) or not title.strip():
        raise ConfigError("manifest title is required")
    if not isinstance(plan_doc, str) or not plan_doc.strip():
        raise ConfigError("manifest plan is required")
    if not isinstance(base_branch, str) or not base_branch.strip():
        raise ConfigError("manifest baseBranch must be a branch name")

    manifest_dir = plan_path.parent
    plan_doc_path = (manifest_dir / plan_doc).resolve()
    if not plan_doc_path.exists():
        raise ConfigError(f"plan document not found: {plan_doc_path}")

    gate = _load_gate(manifest)
    sections = _load_sections(manifest, manifest_dir, programme_id)

    return ProgramConfig(
        repo=repo,
        plan_path=plan_path,
        plan_doc=plan_doc_path,
        programme_id=programme_id,
        title=title.strip(),
        base_branch=base_branch,
        work=repo / ".autopilot" / "programs" / programme_id,
        model=_model(),
        agent=os.environ.get("IH_AGENT", DEFAULT_AGENT),
        serve_url=os.environ.get("IH_SERVE_URL", ""),
        gate=tuple(gate),
        sections=tuple(sections),
    )


def section_by_id(config: ProgramConfig, section_id: str) -> ProgramSection:
    for section in config.sections:
        if section.id == section_id:
            return section
    raise ConfigError(f"unknown section id: {section_id}")
