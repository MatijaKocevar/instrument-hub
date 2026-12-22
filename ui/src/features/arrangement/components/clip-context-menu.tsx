import type { ReactElement } from "react";

import type { ClipContextMenuState } from "../types/editing-types";
import { useFloatingMenu } from "../hooks/use-floating-menu";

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
      className={`flex items-center justify-between gap-[12px] p-[5px_7px] [border:0] rounded-[3px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[11px] text-left cursor-pointer [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:hover:not(:disabled)]:outline-none [&:focus-visible]:[background:var(--ih-panel-hover)] [&:focus-visible]:text-[var(--ih-text-bright)] [&:focus-visible]:outline-none [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed clip-menu__item${danger ? " [&:hover:not(:disabled)]:[background:var(--ih-danger-soft)] [&:hover:not(:disabled)]:text-[#f2c4c4] clip-menu__item--danger" : ""}`}
      role="menuitem"
      data-testid={testId}
      disabled={disabled}
      onClick={() => {
        run(action);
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
      <div
        className="p-[4px_7px_5px] [border-bottom:1px_solid_var(--ih-border)] text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.06em] uppercase clip-menu__header"
        data-testid="clip-menu-header"
      >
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
          <div
            className="h-[1px] m-[3px_4px] [background:var(--ih-border)] clip-menu__separator"
            role="separator"
          />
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
