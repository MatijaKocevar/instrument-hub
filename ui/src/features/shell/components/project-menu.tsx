import { variantClass } from "../../../class-variants";
import { useEffect, useRef, useState, type ReactElement } from "react";

import { projectStatusOf } from "../../../state/utils/project-status";
import type { ShellData } from "../hooks/use-shell-data";
import * as actions from "../../../state/actions";

type ProjectPanel = "none" | "recent";

export function ProjectMenu({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const { app, state } = shell;
  const recentlyUsed = app.project?.recent ?? [];
  const busy = app.projectBusy;
  const status = projectStatusOf(state, busy);
  const {
    path,
    name,
    dirty,
    error: saveError,
    state: saveState,
    label: saveLabel,
  } = status;
  const recent = recentlyUsed;
  const recordingActive =
    state?.recording?.active === true ||
    state?.recording?.finalizing === true ||
    state?.transport.recording === true;
  const recordingHint = "Stop recording before saving or closing the project";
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
    <div className="relative project-menu" data-testid="project" ref={root}>
      <button
        type="button"
        className="flex flex-col gap-[1px] w-[100%] p-[5px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] text-[inherit] [font:inherit] text-left cursor-pointer [&:hover]:[border-color:var(--ih-border-strong)] [&:hover]:[background:var(--ih-panel-raised)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] project-menu__trigger"
        data-testid="project-menu-button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setOpen((current) => !current);
          setPanel("none");
        }}
      >
        <span className="text-[var(--ih-dim)] text-[11px] font-bold tracking-[0.1em] uppercase project-menu__eyebrow">
          Project
        </span>
        <span className="flex items-center gap-[var(--ih-space-1)] min-w-[0] project-menu__title">
          <span
            className="overflow-hidden text-[var(--ih-text-bright)] text-[13px] font-semibold text-ellipsis whitespace-nowrap project-menu__name"
            data-testid="project-name"
          >
            {name.length > 0 ? name : "No project"}
          </span>
          <span
            className="flex-none text-[var(--ih-warning)] text-[14px] leading-[1] project-menu__dirty"
            data-testid="project-dirty"
            data-dirty={dirty ? "true" : "false"}
            aria-label={dirty ? "Unsaved changes" : "Saved"}
          >
            {dirty ? "●" : ""}
          </span>
        </span>
        <span
          className={`overflow-hidden text-[var(--ih-muted)] text-[10px] leading-[1.2] text-ellipsis whitespace-nowrap project-menu__status ${variantClass("project-menu__status--", saveState)} project-menu__status--${saveState}`}
          data-testid="project-save-status"
          data-state={saveState}
          title={saveError.length > 0 ? saveError : undefined}
        >
          {saveLabel}
        </span>
      </button>

      <div
        className="absolute top-[calc(100%_+_var(--ih-space-1))] left-[0] z-[60] flex flex-col gap-[1px] w-[15rem] p-[var(--ih-space-1)] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] shadow-[var(--ih-popover-shadow)] [&[hidden]]:hidden project-menu__popover"
        data-testid="project-menu"
        role="menu"
        hidden={!open}
      >
        {saveError.length > 0 ? (
          <div
            className="flex flex-col gap-[4px] m-[0_0_4px] p-[5px_6px] [border:1px_solid_rgb(217_97_97_/_45%)] rounded-[var(--ih-radius-sm)] [background:var(--ih-danger-soft)] text-[#efb0b0] text-[11px] leading-[1.35] [overflow-wrap:anywhere] project-menu__error"
            data-testid="project-save-error"
            role="alert"
          >
            <span>{saveError}</span>
            {!recordingActive && !busy && path.length > 0 ? (
              <button
                type="button"
                className="self-start p-[2px_7px] [border:1px_solid_rgb(217_97_97_/_45%)] rounded-[4px] [background:transparent] text-[#f3c6c6] [font:inherit] text-[11px] cursor-pointer [&:hover]:[border-color:#efb0b0] project-menu__error-button"
                data-testid="project-retry-save"
                onClick={() => {
                  void actions.saveProject();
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
            className="m-[0_0_4px] p-[5px_6px] [border:1px_solid_rgb(217_97_97_/_45%)] rounded-[var(--ih-radius-sm)] [background:var(--ih-danger-soft)] text-[#efb0b0] text-[11px] leading-[1.35] project-menu__recording-hint"
            data-testid="project-recording-hint"
            role="status"
          >
            {recordingHint}.
          </p>
        ) : null}
        <button
          type="button"
          className="flex items-center justify-between w-[100%] min-h-[32px] p-[4px_6px] [border:0] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[13px] text-left cursor-pointer [&:hover:not(:disabled)]:[background:var(--ih-panel-raised)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-default project-menu__item"
          data-testid="project-new"
          role="menuitem"
          disabled={busy || recordingActive}
          title={recordingActive ? recordingHint : undefined}
          onClick={() => {
            void actions.newProject();
            closeMenu();
          }}
        >
          New project
        </button>
        <button
          type="button"
          className="flex items-center justify-between w-[100%] min-h-[32px] p-[4px_6px] [border:0] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[13px] text-left cursor-pointer [&:hover:not(:disabled)]:[background:var(--ih-panel-raised)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-default project-menu__item"
          data-testid="project-open"
          role="menuitem"
          disabled={busy || recordingActive}
          title={recordingActive ? recordingHint : undefined}
          onClick={() => {
            void actions.openProjectDialog();
            closeMenu();
          }}
        >
          Open project…
        </button>
        <button
          type="button"
          className="flex items-center justify-between w-[100%] min-h-[32px] p-[4px_6px] [border:0] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[13px] text-left cursor-pointer [&:hover:not(:disabled)]:[background:var(--ih-panel-raised)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-default project-menu__item"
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
            void actions.saveProject();
            closeMenu();
          }}
        >
          Save
        </button>
        <button
          type="button"
          className="flex items-center justify-between w-[100%] min-h-[32px] p-[4px_6px] [border:0] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[13px] text-left cursor-pointer [&:hover:not(:disabled)]:[background:var(--ih-panel-raised)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-default project-menu__item"
          data-testid="project-recent-toggle"
          role="menuitem"
          aria-expanded={panel === "recent"}
          onClick={() => {
            togglePanel("recent");
          }}
        >
          Recent projects
          <span
            className="text-[var(--ih-dim)] text-[14px] leading-[1] project-menu__chevron"
            aria-hidden="true"
          >
            ›
          </span>
        </button>

        <div className="h-[1px] m-[var(--ih-space-1)_2px] [background:var(--ih-border)] project-menu__divider" />

        <button
          type="button"
          className="flex items-center justify-between w-[100%] min-h-[32px] p-[4px_6px] [border:0] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[13px] text-left cursor-pointer [&:hover:not(:disabled)]:[background:var(--ih-panel-raised)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-default project-menu__item"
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
            void actions.saveProjectAsDialog();
            closeMenu();
          }}
        >
          Save as…
        </button>
        <button
          type="button"
          className="flex items-center justify-between w-[100%] min-h-[32px] p-[4px_6px] [border:0] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[13px] text-left cursor-pointer [&:hover:not(:disabled)]:[background:var(--ih-panel-raised)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-default project-menu__item"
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
            void actions.closeProject();
            closeMenu();
          }}
        >
          Close project
        </button>

        <div
          className="[&[hidden]]:hidden absolute top-[0] left-[calc(100%_+_var(--ih-space-1))] z-[70] flex flex-col gap-[var(--ih-space-1)] w-[17rem] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] shadow-[var(--ih-popover-shadow)] project-menu__subpanel project-menu__subpanel--recent"
          data-testid="project-recent-panel"
          hidden={panel !== "recent"}
        >
          {recent.length > 0 ? (
            <ul
              className="flex flex-col gap-[1px] max-h-[18rem] m-[0] p-[0] overflow-y-auto [list-style:none] project-menu__list"
              data-testid="project-recent-list"
            >
              {recent.map((entry) => (
                <li key={entry.path}>
                  <button
                    type="button"
                    className="w-[100%] p-[4px_6px] [border:0] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] text-left cursor-pointer [&:hover:not(:disabled)]:[background:var(--ih-panel-raised)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] project-menu__recent"
                    data-testid="project-recent"
                    data-path={entry.path}
                    disabled={busy || recordingActive}
                    title={recordingActive ? recordingHint : undefined}
                    onClick={() => {
                      void actions.openProject(entry.path);
                      closeMenu();
                    }}
                  >
                    {entry.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-[0] p-[4px_6px] text-[var(--ih-muted)] text-[12px] leading-[1.35] project-menu__empty">
              No recent projects
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
