import { useEffect, useRef, useState, type ReactElement } from "react";

import type { ShellData } from "./useShellData";
import "./project-menu.css";

type ProjectPanel = "none" | "recent";

export function ProjectMenu({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const { app, state, store } = shell;
  const project = state?.project;
  const recent = app.project?.recent ?? [];
  const path = project?.path ?? "";
  const name = project?.name ?? "";
  const dirty = project?.dirty === true;
  const busy = app.projectBusy;
  const recordingActive =
    state?.recording?.active === true ||
    state?.recording?.finalizing === true ||
    state?.transport.recording === true;
  const recordingHint = "Stop recording before saving or closing the project";
  const saveError = project?.error.trim() ?? "";
  const saveState =
    busy || app.projectBusy
      ? "saving"
      : saveError.length > 0
        ? "error"
        : dirty
          ? "dirty"
          : project?.saved === true
            ? "saved"
            : path.length > 0
              ? "unsaved"
              : "none";
  const saveLabel =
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
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<ProjectPanel>("none");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const dismiss = (event: PointerEvent): void => {
      if (
        root.current !== null &&
        !root.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setPanel("none");
      }
    };

    const escape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpen(false);
        setPanel("none");
      }
    };

    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);

    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const closeMenu = (): void => {
    setOpen(false);
    setPanel("none");
  };

  const togglePanel = (next: ProjectPanel): void => {
    setPanel((current) => (current === next ? "none" : next));
  };

  return (
    <div className="project-menu" data-testid="project" ref={root}>
      <button
        type="button"
        className="project-menu__trigger"
        data-testid="project-menu-button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setOpen((current) => !current);
          setPanel("none");
        }}
      >
        <span className="project-menu__eyebrow">Project</span>
        <span className="project-menu__title">
          <span className="project-menu__name" data-testid="project-name">
            {name.length > 0 ? name : "No project"}
          </span>
          <span
            className="project-menu__dirty"
            data-testid="project-dirty"
            data-dirty={dirty ? "true" : "false"}
            aria-label={dirty ? "Unsaved changes" : "Saved"}
          >
            {dirty ? "●" : ""}
          </span>
        </span>
        <span
          className={`project-menu__status project-menu__status--${saveState}`}
          data-testid="project-save-status"
          data-state={saveState}
          title={saveError.length > 0 ? saveError : undefined}
        >
          {saveLabel}
        </span>
      </button>

      <div
        className="project-menu__popover"
        data-testid="project-menu"
        role="menu"
        hidden={!open}
      >
        {saveError.length > 0 ? (
          <div
            className="project-menu__error"
            data-testid="project-save-error"
            role="alert"
          >
            <span>{saveError}</span>
            {!recordingActive && !busy && path.length > 0 ? (
              <button
                type="button"
                className="project-menu__error-button"
                data-testid="project-retry-save"
                onClick={() => {
                  void store.saveProject();
                  closeMenu();
                }}
              >
                Retry save
              </button>
            ) : null}
          </div>
        ) : null}
        {recordingActive ? (
          <p
            className="project-menu__recording-hint"
            data-testid="project-recording-hint"
            role="status"
          >
            {recordingHint}.
          </p>
        ) : null}
        <button
          type="button"
          className="project-menu__item"
          data-testid="project-new"
          role="menuitem"
          disabled={busy || recordingActive}
          title={recordingActive ? recordingHint : undefined}
          onClick={() => {
            void store.newProject();
            closeMenu();
          }}
        >
          New project
        </button>
        <button
          type="button"
          className="project-menu__item"
          data-testid="project-open"
          role="menuitem"
          disabled={busy || recordingActive}
          title={recordingActive ? recordingHint : undefined}
          onClick={() => {
            void store.openProjectDialog();
            closeMenu();
          }}
        >
          Open project…
        </button>
        <button
          type="button"
          className="project-menu__item"
          data-testid="project-save"
          role="menuitem"
          disabled={busy || recordingActive || path.length === 0}
          title={
            recordingActive
              ? recordingHint
              : path.length === 0
                ? "Save the project first"
                : "Save project"
          }
          onClick={() => {
            void store.saveProject();
            closeMenu();
          }}
        >
          Save
        </button>
        <button
          type="button"
          className="project-menu__item"
          data-testid="project-recent-toggle"
          role="menuitem"
          aria-expanded={panel === "recent"}
          onClick={() => {
            togglePanel("recent");
          }}
        >
          Recent projects
          <span className="project-menu__chevron" aria-hidden="true">
            ›
          </span>
        </button>

        <div className="project-menu__divider" />

        <button
          type="button"
          className="project-menu__item"
          data-testid="project-save-as"
          role="menuitem"
          disabled={busy || recordingActive || path.length === 0}
          title={
            recordingActive
              ? recordingHint
              : path.length === 0
                ? "Save the project first"
                : "Save project as…"
          }
          onClick={() => {
            void store.saveProjectAsDialog();
            closeMenu();
          }}
        >
          Save as…
        </button>
        <button
          type="button"
          className="project-menu__item"
          data-testid="project-close"
          role="menuitem"
          disabled={busy || recordingActive || path.length === 0}
          title={
            recordingActive
              ? recordingHint
              : path.length === 0
                ? "Open a project first"
                : "Close project"
          }
          onClick={() => {
            void store.closeProject();
            closeMenu();
          }}
        >
          Close project
        </button>

        <div
          className="project-menu__subpanel project-menu__subpanel--recent"
          data-testid="project-recent-panel"
          hidden={panel !== "recent"}
        >
          {recent.length > 0 ? (
            <ul
              className="project-menu__list"
              data-testid="project-recent-list"
            >
              {recent.map((entry) => (
                <li key={entry.path}>
                  <button
                    type="button"
                    className="project-menu__recent"
                    data-testid="project-recent"
                    data-path={entry.path}
                    disabled={busy || recordingActive}
                    title={recordingActive ? recordingHint : undefined}
                    onClick={() => {
                      void store.openProject(entry.path);
                      closeMenu();
                    }}
                  >
                    {entry.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="project-menu__empty">No recent projects</p>
          )}
        </div>
      </div>
    </div>
  );
}
