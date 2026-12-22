import type { ReactElement } from "react";

import type { ClipContextMenuState } from "./editingTypes";
import { useFloatingMenu } from "./useFloatingMenu";

interface ClipContextMenuProps {
  readonly menu: ClipContextMenuState;
  readonly selectedCount: number;
  readonly editingLocked: boolean;
  readonly hasClipboard: boolean;
  readonly clipMuted: boolean | null;
  readonly onSplitAtPlayhead: () => void;
  readonly onDuplicate: () => void;
  readonly onCopy: () => void;
  readonly onPasteHere: () => void;
  readonly onPasteAtPlayhead: () => void;
  readonly onDelete: () => void;
  readonly onToggleMute: () => void;
  readonly onClose: () => void;
}

export function ClipContextMenu({
  menu,
  selectedCount,
  editingLocked,
  hasClipboard,
  clipMuted,
  onSplitAtPlayhead,
  onDuplicate,
  onCopy,
  onPasteHere,
  onPasteAtPlayhead,
  onDelete,
  onToggleMute,
  onClose,
}: ClipContextMenuProps): ReactElement {
  const isClip = menu.clipId !== null;
  const floating = useFloatingMenu(menu.x, menu.y, onClose);
  const run = (action: () => void): void => {
    action();
    onClose();
  };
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
        run(action);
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
      aria-label={isClip ? "Clip actions" : "Lane actions"}
      data-testid="clip-context-menu"
      data-menu-kind={isClip ? "clip" : "lane"}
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
      <div className="clip-menu__header" data-testid="clip-menu-header">
        {isClip
          ? selectedCount > 1
            ? `${String(selectedCount)} clips selected`
            : "Clip"
          : `${menu.trackId} · ${String(menu.tick)} ticks`}
      </div>
      {isClip ? (
        <>
          {item(
            "clip-menu-split",
            "Split at playhead",
            "Ctrl+E",
            editingLocked,
            onSplitAtPlayhead,
          )}
          {item(
            "clip-menu-duplicate",
            "Duplicate",
            "Ctrl+D",
            editingLocked,
            onDuplicate,
          )}
          {item("clip-menu-copy", "Copy", "Ctrl+C", false, onCopy)}
          {item(
            "clip-menu-mute",
            clipMuted === true ? "Unmute" : "Mute",
            "",
            editingLocked,
            onToggleMute,
          )}
          {item(
            "clip-menu-paste",
            "Paste at playhead",
            "Ctrl+V",
            editingLocked || !hasClipboard,
            onPasteAtPlayhead,
          )}
          <div className="clip-menu__separator" role="separator" />
          {item(
            "clip-menu-delete",
            selectedCount > 1
              ? `Delete ${String(selectedCount)} clips`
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
            "clip-menu-paste",
            "Paste here",
            "Ctrl+V",
            editingLocked || !hasClipboard,
            onPasteHere,
          )}
          {item(
            "clip-menu-paste-playhead",
            "Paste at playhead",
            "",
            editingLocked || !hasClipboard,
            onPasteAtPlayhead,
          )}
        </>
      )}
    </div>
  );
}
