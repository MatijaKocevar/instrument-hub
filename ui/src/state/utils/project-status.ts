import type { ControlState } from "../../api/client";

export type ProjectSaveState =
  "saving" | "error" | "dirty" | "saved" | "unsaved" | "none";

export interface ProjectStatus {
  readonly name: string;
  readonly path: string;
  readonly state: ProjectSaveState;
  readonly label: string;
  readonly error: string;
  readonly dirty: boolean;
}

export function projectStatusOf(
  state: ControlState | null,
  busy: boolean,
): ProjectStatus {
  const project = state?.project ?? null;
  const path = project?.path ?? "";
  const name = project?.name ?? "";
  const dirty = project?.dirty === true;
  const error = project?.error.trim() ?? "";
  let saveState: ProjectSaveState = "none";

  if (busy) saveState = "saving";
  else if (project !== null) {
    if (error.length > 0) saveState = "error";
    else if (dirty) saveState = "dirty";
    else if (project.saved === true) saveState = "saved";
    else if (path.length > 0) saveState = "unsaved";
  }

  const label =
    saveState === "saving"
      ? "Saving…"
      : saveState === "error"
        ? "Save failed"
        : saveState === "dirty"
          ? "Unsaved changes"
          : saveState === "saved"
            ? "Saved"
            : saveState === "unsaved"
              ? "Not saved yet"
              : "No project";

  return { name, path, state: saveState, label, error, dirty };
}
