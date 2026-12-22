import type { ReactElement } from "react";

import { useFloatingMenu } from "../../../hooks/use-floating-menu";
import { noteName } from "../utils/midi-roll-geometry";

export type PianoRollMenuState =
  | {
      readonly kind: "note";
      readonly x: number;
      readonly y: number;
      readonly noteId: string;
    }
  | {
      readonly kind: "grid";
      readonly x: number;
      readonly y: number;
      readonly tick: number;
      readonly pitch: number;
    };

interface PianoRollContextMenuProps {
  readonly menu: PianoRollMenuState;
  readonly selectedCount: number;
  readonly editingLocked: boolean;
  readonly onDuplicate: () => void;
  readonly onDelete: () => void;
  readonly onAddAt: (tick: number, pitch: number) => void;
  readonly onClose: () => void;
}

export function PianoRollContextMenu({
  menu,
  selectedCount,
  editingLocked,
  onDuplicate,
  onDelete,
  onAddAt,
  onClose,
}: PianoRollContextMenuProps): ReactElement {
  const floating = useFloatingMenu(menu.x, menu.y, onClose);
  const item = (
    testId: string,
    label: string,
    shortcut: string,
    disabled: boolean,
    action: () => void,
    danger = false,
  ): ReactElement => (
    <button
      type="button"
      className={`flex items-center justify-between gap-[12px] p-[5px_7px] [border:0] rounded-[3px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[11px] text-left cursor-pointer [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:hover:not(:disabled)]:outline-none [&:focus-visible]:[background:var(--ih-panel-hover)] [&:focus-visible]:text-[var(--ih-text-bright)] [&:focus-visible]:outline-none [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed clip-menu__item${danger ? " [&:hover:not(:disabled)]:[background:var(--ih-danger-soft)] [&:hover:not(:disabled)]:text-[#f2c4c4] clip-menu__item--danger" : ""}`}
      role="menuitem"
      data-testid={testId}
      disabled={disabled}
      onClick={() => {
        action();
        onClose();
      }}
    >
      <span>{label}</span>
      {shortcut.length > 0 ? (
        <span className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] clip-menu__shortcut">
          {shortcut}
        </span>
      ) : null}
    </button>
  );

  return (
    <div
      ref={floating.ref}
      className="fixed z-[40] flex flex-col min-w-[190px] p-[4px] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel-raised)] shadow-[var(--ih-popover-shadow)] clip-menu"
      role="menu"
      aria-label={menu.kind === "note" ? "Note actions" : "Grid actions"}
      data-testid="piano-roll-context-menu"
      data-menu-kind={menu.kind}
      tabIndex={-1}
      style={floating.style}
      onKeyDown={floating.onKeyDown}
      onPointerDown={(event) => {
        event.stopPropagation();
      }}
      onContextMenu={(event) => {
        event.preventDefault();
      }}
    >
      <div
        className="p-[4px_7px_5px] [border-bottom:1px_solid_var(--ih-border)] text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.06em] uppercase clip-menu__header"
        data-testid="piano-roll-menu-header"
      >
        {menu.kind === "note"
          ? selectedCount > 1
            ? `${String(selectedCount)} notes selected`
            : "Note"
          : `${noteName(menu.pitch)} · tick ${String(menu.tick)}`}
      </div>
      {menu.kind === "note" ? (
        <>
          {item(
            "piano-roll-menu-duplicate",
            selectedCount > 1
              ? `Duplicate ${String(selectedCount)} notes`
              : "Duplicate",
            "Alt+drag",
            editingLocked,
            onDuplicate,
          )}
          <div
            className="h-[1px] m-[3px_4px] [background:var(--ih-border)] clip-menu__separator"
            role="separator"
          />
          {item(
            "piano-roll-menu-delete",
            selectedCount > 1
              ? `Delete ${String(selectedCount)} notes`
              : "Delete",
            "Del",
            editingLocked,
            onDelete,
            true,
          )}
        </>
      ) : (
        <>
          {item(
            "piano-roll-menu-add",
            "Add note here",
            "",
            editingLocked,
            () => {
              onAddAt(menu.tick, menu.pitch);
            },
          )}
        </>
      )}
    </div>
  );
}
