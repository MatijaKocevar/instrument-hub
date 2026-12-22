import { useEffect, useRef, useState, type ReactElement } from "react";

import type { ShellRoute } from "../../../state/utils/router";
import type { ShellData } from "../hooks/use-shell-data";
import * as actions from "../../../state/actions";

type MenuId = "file" | "edit" | "view" | "settings" | "help";

interface MenuItem {
  readonly label: string;
  readonly shortcut?: string;
  readonly disabled?: boolean;
  readonly dividerBefore?: boolean;
  readonly onSelect: () => void;
}

const MENUS: readonly { readonly id: MenuId; readonly label: string }[] = [
  { id: "file", label: "File" },
  { id: "edit", label: "Edit" },
  { id: "view", label: "View" },
  { id: "settings", label: "Settings" },
  { id: "help", label: "Help" },
];

export function AppMenuBar({
  shell,
  route,
  navigate,
  prefetch,
  sidebarOpen,
  onToggleSidebar,
}: {
  readonly shell: ShellData;
  readonly route: ShellRoute;
  readonly navigate: (path: string) => void;
  readonly prefetch: (route: ShellRoute) => void;
  readonly sidebarOpen: boolean;
  readonly onToggleSidebar: () => void;
}): ReactElement {
  const { app, state } = shell;
  const [open, setOpen] = useState<MenuId | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const busy = app.projectBusy;
  const path = state?.project?.path ?? "";
  const recordingActive =
    state?.recording?.active === true ||
    state?.recording?.finalizing === true ||
    state?.transport.recording === true;
  const projectLocked = busy || recordingActive;
  const canUndo = state?.arrangement?.canUndo === true;
  const canRedo = state?.arrangement?.canRedo === true;
  const recent = app.project?.recent ?? [];

  useEffect(() => {
    if (open === null) return;

    const dismiss = (event: PointerEvent): void => {
      if (root.current !== null && !root.current.contains(event.target as Node))
        setOpen(null);
    };

    const escape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setOpen(null);
    };

    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);

    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const go = (target: ShellRoute): void => {
    setOpen(null);
    prefetch(target);
    navigate(`/${target}`);
  };

  const itemsFor = (id: MenuId): readonly MenuItem[] => {
    if (id === "file")
      return [
        {
          label: "New project",
          disabled: projectLocked,
          onSelect: () => {
            setOpen(null);
            void actions.newProject();
          },
        },
        {
          label: "Open project…",
          disabled: projectLocked,
          onSelect: () => {
            setOpen(null);
            void actions.openProjectDialog();
          },
        },
        {
          label: "Save",
          shortcut: "Ctrl+S",
          disabled: projectLocked || path.length === 0,
          onSelect: () => {
            setOpen(null);
            void actions.saveProject();
          },
        },
        {
          label: "Save as…",
          disabled: projectLocked || path.length === 0,
          onSelect: () => {
            setOpen(null);
            void actions.saveProjectAsDialog();
          },
        },
        {
          label: "Close project",
          disabled: projectLocked || path.length === 0,
          onSelect: () => {
            setOpen(null);
            void actions.closeProject();
          },
        },
        ...recent.slice(0, 5).map((entry, index): MenuItem => ({
          label: entry.name,
          dividerBefore: index === 0,
          disabled: projectLocked,
          onSelect: () => {
            setOpen(null);
            void actions.openProject(entry.path);
          },
        })),
      ];

    if (id === "edit")
      return [
        {
          label: "Undo",
          shortcut: "Ctrl+Z",
          disabled: !canUndo,
          onSelect: () => {
            setOpen(null);
            void actions.undoArrangement();
          },
        },
        {
          label: "Redo",
          shortcut: "Ctrl+Shift+Z",
          disabled: !canRedo,
          onSelect: () => {
            setOpen(null);
            void actions.redoArrangement();
          },
        },
      ];

    if (id === "view")
      return [
        {
          label: "Grid",
          disabled: route === "grid",
          onSelect: () => {
            go("grid");
          },
        },
        {
          label: "Arrangement",
          disabled: route === "arrangement",
          onSelect: () => {
            go("arrangement");
          },
        },
        {
          label: sidebarOpen ? "Hide sidebar" : "Show sidebar",
          dividerBefore: true,
          onSelect: () => {
            setOpen(null);
            onToggleSidebar();
          },
        },
      ];

    if (id === "settings")
      return [
        {
          label: "Settings",
          disabled: route === "settings",
          onSelect: () => {
            go("settings");
          },
        },
        {
          label: "Audio & MIDI",
          disabled: route === "audio",
          onSelect: () => {
            go("audio");
          },
        },
        {
          label: "Plugins",
          disabled: route === "plugins",
          onSelect: () => {
            go("plugins");
          },
        },
      ];

    return [
      {
        label: "About Instrument Hub",
        onSelect: () => {
          go("settings");
        },
      },
    ];
  };

  return (
    <div
      ref={root}
      className="relative z-[90] flex h-[var(--app-menubar-height)] flex-none items-center gap-[2px] px-[8px] [border-bottom:1px_solid_var(--ih-border)] [background:var(--ih-shell)] text-[var(--ih-text)] app-menubar"
      role="menubar"
      aria-label="Application menu"
      data-testid="app-menubar"
    >
      {MENUS.map((menu) => {
        const isOpen = open === menu.id;
        const items = isOpen ? itemsFor(menu.id) : [];

        return (
          <div key={menu.id} className="relative">
            <button
              type="button"
              className={`flex h-[22px] items-center rounded-[4px] px-[8px] [border:0] text-[12px] font-medium cursor-pointer ${isOpen ? "[background:var(--ih-panel-raised)] text-[var(--ih-text-bright)]" : "[background:transparent] text-[var(--ih-text)] hover:[background:var(--ih-panel-raised)] hover:text-[var(--ih-text-bright)]"}`}
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={isOpen}
              data-testid={`app-menu-${menu.id}`}
              onClick={() => {
                setOpen((current) => (current === menu.id ? null : menu.id));
              }}
              onPointerEnter={() => {
                if (open !== null && open !== menu.id) setOpen(menu.id);
              }}
            >
              {menu.label}
            </button>

            {isOpen ? (
              <div
                className="absolute top-[calc(100%_+_4px)] left-[0] z-[100] flex min-w-[12.5rem] flex-col gap-[1px] rounded-[var(--ih-radius-sm)] [border:1px_solid_var(--ih-border-strong)] [background:var(--ih-panel)] p-[5px] shadow-[var(--ih-popover-shadow)] app-menubar__menu"
                role="menu"
                aria-label={menu.label}
                data-testid={`app-menu-${menu.id}-menu`}
              >
                {items.map((item) => (
                  <div key={`${menu.id}-${item.label}`}>
                    {item.dividerBefore === true ? (
                      <div className="my-[4px] h-[1px] [background:var(--ih-border)]" />
                    ) : null}
                    <button
                      type="button"
                      className="flex w-[100%] items-center justify-between gap-[var(--ih-space-3)] rounded-[4px] px-[8px] py-[4px] [border:0] [background:transparent] text-left text-[12px] text-[var(--ih-text)] cursor-pointer [&:hover:not(:disabled)]:[background:var(--ih-panel-raised)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:cursor-default [&:disabled]:opacity-[0.4]"
                      role="menuitem"
                      disabled={item.disabled === true}
                      onClick={item.onSelect}
                    >
                      <span>{item.label}</span>
                      {item.shortcut !== undefined ? (
                        <span className="text-[10px] text-[var(--ih-dim)]">
                          {item.shortcut}
                        </span>
                      ) : null}
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        );
      })}

      <span className="ml-auto truncate px-[8px] text-[11px] text-[var(--ih-dim)]">
        {state?.project?.name ?? ""}
        {state?.project?.dirty === true ? " ●" : ""}
      </span>
    </div>
  );
}
