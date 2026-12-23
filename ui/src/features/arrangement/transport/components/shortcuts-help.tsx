import { useRef } from "react";
import type { ReactElement } from "react";

import { useDialogFocus } from "../../hooks/use-dialog-focus";

interface ShortcutsHelpProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

const SHORTCUTS: readonly [string, string][] = [
  ["Space", "Play / stop"],
  ["Home", "Rewind to start"],
  ["R", "Record / stop recording"],
  ["L", "Toggle loop"],
  ["F", "Toggle follow playhead"],
  ["G", "Toggle snap"],
  ["+ / −", "Zoom in / out"],
  ["0", "Reset zoom"],
  ["Ctrl/Cmd + Z", "Undo arrangement edit"],
  ["Ctrl/Cmd + Y", "Redo arrangement edit"],
  ["Delete / Backspace", "Delete selected clips"],
  ["Ctrl/Cmd + A", "Select all clips"],
  ["Ctrl/Cmd + D", "Duplicate selected clips"],
  ["Ctrl/Cmd + C / V", "Copy / paste clips"],
  ["Ctrl/Cmd + E", "Split selected clips at playhead"],
  ["Escape", "Cancel drag or close menu"],
  ["?", "Toggle this help"],
];

export function ShortcutsHelp({
  open,
  onClose,
}: ShortcutsHelpProps): ReactElement | null {
  const dialogRef = useRef<HTMLDivElement>(null);

  useDialogFocus(open, dialogRef, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-[0] z-[80] grid [place-items:center] p-[16px] [background:rgb(0_0_0_/_55%)] arrangement-shortcuts__backdrop"
      data-testid="arrangement-shortcuts-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="w-[min(420px,_100%)] max-h-[min(520px,_90vh)] overflow-auto p-[14px] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] shadow-[var(--ih-popover-shadow)] [&_kbd]:inline-block [&_kbd]:p-[1px_6px] [&_kbd]:[border:1px_solid_var(--ih-border-strong)] [&_kbd]:rounded-[4px] [&_kbd]:[background:var(--ih-inset)] [&_kbd]:text-[var(--ih-text-bright)] [&_kbd]:[font-family:var(--ih-mono)] [&_kbd]:text-[11px] arrangement-shortcuts"
        role="dialog"
        aria-modal="true"
        aria-label="Arrangement keyboard shortcuts"
        data-testid="arrangement-shortcuts-dialog"
        tabIndex={-1}
      >
        <div className="flex items-center justify-between gap-[8px] arrangement-shortcuts__head">
          <h2 className="m-[0] text-[var(--ih-text-bright)] text-[15px] font-semibold arrangement-shortcuts__title">
            Keyboard shortcuts
          </h2>
          <button
            type="button"
            className="min-w-[26px] min-h-[26px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] cursor-pointer arrangement-shortcuts__close"
            data-testid="arrangement-shortcuts-close"
            aria-label="Close keyboard shortcuts"
            title="Close keyboard shortcuts (Esc)"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <p className="m-[4px_0_10px] text-[var(--ih-muted)] text-[11px] arrangement-shortcuts__note">
          Shortcuts are ignored while typing in an input or select, and while a
          dialog or menu is open.
        </p>
        <dl className="flex flex-col gap-[5px] m-[0] arrangement-shortcuts__list">
          {SHORTCUTS.map(([key, action]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-[12px] text-[12px] [&_dt]:m-[0] [&_dd]:m-[0] [&_dd]:text-[var(--ih-muted)] [&_dd]:text-right arrangement-shortcuts__row"
            >
              <dt>
                <kbd>{key}</kbd>
              </dt>
              <dd>{action}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
