import type { ReactElement } from "react";

import { useFloatingMenu } from "../../useFloatingMenu";
import { noteName } from "./midiRollGeometry";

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
      className={`clip-menu__item${danger ? " clip-menu__item--danger" : ""}`}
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
        <span className="clip-menu__shortcut">{shortcut}</span>
      ) : null}
    </button>
  );

  return (
    <div
      ref={floating.ref}
      className="clip-menu"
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
      <div className="clip-menu__header" data-testid="piano-roll-menu-header">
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
          <div className="clip-menu__separator" role="separator" />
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
