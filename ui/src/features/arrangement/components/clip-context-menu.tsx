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
      className={`flex h-[21px] items-center justify-between gap-[12px] border-0 bg-transparent px-[7px] text-left text-[11px] leading-none text-[var(--ab-text)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] focus-visible:bg-[var(--ab-hover)] focus-visible:text-[var(--ab-text-bright)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 clip-menu__item${danger ? " hover:bg-[#3a1f1f] hover:text-[var(--ab-red)] focus-visible:bg-[#3a1f1f] focus-visible:text-[var(--ab-red)] clip-menu__item--danger" : ""}`}
      role="menuitem"
      data-testid={testId}
      data-help={label}
      disabled={disabled}
      onClick={() => {
        run(action);
      }}
    >
      <span>{label}</span>
      {shortcut.length > 0 ? (
        <span className="text-[var(--ab-dim)] [font-family:var(--ih-mono)] text-[9px] clip-menu__shortcut">
          {shortcut}
        </span>
      ) : null}
    </button>
  );

  return (
    <div
      ref={floating.ref}
      className="fixed z-[40] flex min-w-[190px] flex-col border border-[var(--ab-line)] bg-[var(--ab-row)] p-[2px] shadow-[0_2px_8px_rgb(0_0_0_/_45%)] clip-menu"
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
        className="border-b border-[var(--ab-line)] px-[7px] pb-[4px] pt-[2px] text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] clip-menu__header"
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
            className="m-[2px_4px] h-[1px] bg-[var(--ab-line)] clip-menu__separator"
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
