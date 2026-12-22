import type { ControlProjectCommand } from "../../api/client";
import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";

export async function loadProject(): Promise<boolean> {
  try {
    const project = await ctx().api.getProject();

    ctx().patch({ project });
    return true;
  } catch {
    return false;
  }
}

export function newProject(path?: string, name?: string): Promise<boolean> {
  return run(
    {
      action: "new",
      ...(path !== undefined ? { path } : {}),
      ...(name !== undefined ? { name } : {}),
    },
    true,
    "Could not create project",
    "Project created",
    true,
  );
}

export function openProject(path: string): Promise<boolean> {
  return run(
    { action: "open", path },
    true,
    "Could not open project",
    "Project opened",
    true,
  );
}

export async function openProjectDialog(): Promise<boolean> {
  const path = await chooseProjectPath("open");

  return path === null ? false : openProject(path);
}

export function saveProject(): Promise<boolean> {
  const project = ctx().getSnapshot().project;

  return project === null || project.path.length === 0
    ? saveProjectAsDialog()
    : run({ action: "save" }, false, "Could not save project", "Project saved");
}

export function saveProjectAs(path: string): Promise<boolean> {
  return run(
    { action: "save-as", path },
    false,
    "Could not save project",
    "Project saved",
  );
}

export async function saveProjectAsDialog(): Promise<boolean> {
  const path = await chooseProjectPath("save");

  return path === null ? false : saveProjectAs(path);
}

export function closeProject(): Promise<boolean> {
  return run(
    { action: "close" },
    true,
    "Could not close project",
    "Project closed",
    true,
  );
}

async function chooseProjectPath(
  mode: "open" | "save",
): Promise<string | null> {
  ctx().patch({ projectBusy: true });

  try {
    const project = ctx().getSnapshot().project;
    const currentPath = project?.path || project?.recent[0]?.path || "";
    const suggestedName = project?.name || "Untitled";

    let status = await ctx().api.beginProjectDialog({
      mode,
      currentPath,
      suggestedName,
    });

    while (status.state === "pending") {
      await new Promise((resolve) => setTimeout(resolve, 120));
      status = await ctx().api.getProjectDialog(status.id);
    }

    ctx().patch({ projectBusy: false });

    return status.state === "done" ? status.path : null;
  } catch (error) {
    ctx().patch({ projectBusy: false });
    ctx().notify(
      failureToast("Could not open the file chooser", error, "project-dialog"),
    );
    return null;
  }
}

async function run(
  command: ControlProjectCommand,
  reloadState: boolean,
  failureTitle: string,
  successTitle: string,
  reloadArrangement = false,
): Promise<boolean> {
  ctx().patch({ projectBusy: true });

  try {
    const project = await ctx().api.updateProject(command);
    const snapshot = ctx().getSnapshot();
    const [stateResult, arrangementResult] = await Promise.allSettled([
      reloadState ? ctx().api.getState() : Promise.resolve(snapshot.state),
      reloadArrangement ? ctx().api.getArrangement() : Promise.resolve(null),
    ]);
    const state =
      stateResult.status === "fulfilled" && stateResult.value !== null
        ? stateResult.value
        : snapshot.state;
    const arrangement =
      arrangementResult.status === "fulfilled" &&
      arrangementResult.value !== null
        ? arrangementResult.value
        : snapshot.arrangement;

    ctx().patch({
      project,
      projectBusy: false,
      ...(state !== null
        ? {
            phase: "ready" as const,
            state: { ...state, project },
            updatedAt: ctx().now(),
          }
        : {}),
      ...(reloadArrangement ? { arrangement } : {}),
    });

    ctx().notify({
      severity: "success",
      title: successTitle,
      ...(project.name.length > 0 ? { detail: project.name } : {}),
      key: "project",
    });

    return true;
  } catch (error) {
    ctx().patch({ projectBusy: false });
    ctx().notify(failureToast(failureTitle, error, "project"));
    return false;
  }
}
