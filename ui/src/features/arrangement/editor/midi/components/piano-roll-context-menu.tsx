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
    help: string,
    danger = false,
  ): ReactElement => (
    <button
      type="button"
      className={`flex h-[21px] w-[100%] items-center justify-between gap-[12px] border-0 bg-transparent px-[8px] text-left text-[11px] text-[var(--ab-text)] cursor-pointer focus-visible:outline-none disabled:opacity-40 disabled:cursor-not-allowed clip-menu__item ${
        danger
          ? "hover:bg-[var(--ih-danger-soft)] hover:text-[var(--ih-danger-text)] focus-visible:bg-[var(--ih-danger-soft)] focus-visible:text-[var(--ih-danger-text)] clip-menu__item--danger"
          : "hover:bg-[var(--ab-selected)] hover:text-[var(--ab-text-bright)] focus-visible:bg-[var(--ab-selected)] focus-visible:text-[var(--ab-text-bright)]"
      }`}
      role="menuitem"
      data-testid={testId}
      data-help={help}
      disabled={disabled}
      onClick={() => {
        action();
        onClose();
      }}
    >
      <span>{label}</span>
      {shortcut.length > 0 ? (
        <span className="text-[9px] text-[var(--ab-dim)] [font-family:var(--ih-mono)] clip-menu__shortcut">
          {shortcut}
        </span>
      ) : null}
    </button>
  );

  return (
    <div
      ref={floating.ref}
      className="fixed z-[40] flex min-w-[190px] flex-col border border-[var(--ab-line)] bg-[var(--ab-row)] py-[2px] clip-menu"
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
        className="flex h-[20px] items-center border-b border-[var(--ab-line)] px-[8px] text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] clip-menu__header"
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
            "Duplicate the selected notes.",
          )}
          <div
            className="m-[3px_4px] h-[1px] bg-[var(--ab-line)] clip-menu__separator"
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
            "Delete the selected notes from the clip.",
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
            "Add a note at this pitch and time position.",
          )}
        </>
      )}
    </div>
  );
}
