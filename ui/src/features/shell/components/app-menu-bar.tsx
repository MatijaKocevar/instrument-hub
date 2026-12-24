import { useEffect, useRef, useState, type ReactElement } from "react";

import type { ShellRoute } from "../../../state/utils/router";
import type { ShellData } from "../hooks/use-shell-data";
import * as actions from "../../../state/actions";

type MenuId = "file" | "edit" | "view" | "settings" | "help";

interface MenuItem {
  readonly label: string;
  readonly shortcut?: string;
  readonly help?: string;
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
        {
          label: "Restart instruments",
          dividerBefore: true,
          help: "Restart the shared instrument host and restore every track's saved plug-in state. Use this when instruments are stuck, recovering or unavailable.",
          disabled: app.instrumentsBusy,
          onSelect: () => {
            setOpen(null);
            void actions.restartInstruments();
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
      className="relative z-[90] flex h-[22px] flex-none items-center gap-0 border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[3px] text-[var(--ab-text)] app-menubar"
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
              className={`flex h-[20px] items-center border-0 px-[7px] text-[11px] leading-none cursor-pointer ${isOpen ? "bg-[var(--ab-selected)] text-[var(--ab-text-bright)]" : "bg-transparent text-[var(--ab-text)] hover:bg-[var(--ab-selected)] hover:text-[var(--ab-text-bright)]"}`}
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
                className="absolute left-0 top-full z-[100] flex min-w-[190px] flex-col gap-0 border border-[var(--ab-line)] bg-[var(--ab-row)] py-[3px] shadow-[var(--ih-popover-shadow)] app-menubar__menu"
                role="menu"
                aria-label={menu.label}
                data-testid={`app-menu-${menu.id}-menu`}
              >
                {items.map((item) => (
                  <div key={`${menu.id}-${item.label}`}>
                    {item.dividerBefore === true ? (
                      <div className="my-[3px] h-px bg-[var(--ab-line)]" />
                    ) : null}
                    <button
                      type="button"
                      className="flex h-[21px] w-full items-center justify-between gap-[18px] border-0 bg-transparent px-[8px] text-left text-[11px] text-[var(--ab-text)] cursor-pointer hover:enabled:bg-[var(--ab-selected)] hover:enabled:text-[var(--ab-text-bright)] disabled:cursor-default disabled:opacity-40"
                      role="menuitem"
                      data-help={item.help}
                      disabled={item.disabled === true}
                      onClick={item.onSelect}
                    >
                      <span>{item.label}</span>
                      {item.shortcut !== undefined ? (
                        <span className="text-[10px] text-[var(--ab-dim)]">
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

      <span className="ml-auto truncate px-[8px] text-[10px] text-[var(--ab-dim)]">
        {state?.project?.name ?? ""}
        {state?.project?.dirty === true ? " ●" : ""}
      </span>
    </div>
  );
}
