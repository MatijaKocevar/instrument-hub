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
        className="w-[min(420px,_100%)] max-h-[min(520px,_90vh)] overflow-auto border border-[var(--ab-line)] bg-[var(--ab-row)] p-[12px] shadow-[0_2px_10px_rgb(0_0_0_/_45%)] [&_kbd]:inline-block [&_kbd]:min-w-[24px] [&_kbd]:p-[1px_5px] [&_kbd]:[border:1px_solid_var(--ab-line-soft)] [&_kbd]:rounded-[1px] [&_kbd]:bg-[var(--ab-deep)] [&_kbd]:text-center [&_kbd]:text-[var(--ab-text-bright)] [&_kbd]:[font-family:var(--ih-mono)] [&_kbd]:text-[10px] arrangement-shortcuts"
        role="dialog"
        aria-modal="true"
        aria-label="Arrangement keyboard shortcuts"
        data-testid="arrangement-shortcuts-dialog"
        tabIndex={-1}
      >
        <div className="flex items-center justify-between gap-[8px] border-b border-[var(--ab-line)] pb-[6px] arrangement-shortcuts__head">
          <h2 className="m-[0] text-[var(--ab-text-bright)] text-[12px] font-bold arrangement-shortcuts__title">
            Keyboard shortcuts
          </h2>
          <button
            type="button"
            className="min-w-[22px] h-[22px] border border-[var(--ab-line)] bg-[var(--ab-row)] text-[var(--ab-text)] text-[13px] leading-none hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] arrangement-shortcuts__close"
            data-testid="arrangement-shortcuts-close"
            aria-label="Close keyboard shortcuts"
            title="Close keyboard shortcuts (Esc)"
            data-help="Close the keyboard shortcut reference."
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <p className="m-[6px_0_8px] text-[var(--ab-muted)] text-[10px] leading-[1.4] arrangement-shortcuts__note">
          Shortcuts are ignored while typing in an input or select, and while a
          dialog or menu is open.
        </p>
        <dl className="flex flex-col gap-[1px] m-[0] arrangement-shortcuts__list">
          {SHORTCUTS.map(([key, action]) => (
            <div
              key={key}
              className="flex h-[21px] items-center justify-between gap-[12px] px-[2px] text-[11px] [&_dt]:m-[0] [&_dd]:m-[0] [&_dd]:text-[var(--ab-muted)] [&_dd]:text-right arrangement-shortcuts__row"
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
