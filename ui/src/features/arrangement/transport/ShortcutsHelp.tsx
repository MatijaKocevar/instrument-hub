import { useRef } from "react";
import type { ReactElement } from "react";

import { useDialogFocus } from "../useDialogFocus";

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
      className="arrangement-shortcuts__backdrop"
      data-testid="arrangement-shortcuts-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="arrangement-shortcuts"
        role="dialog"
        aria-modal="true"
        aria-label="Arrangement keyboard shortcuts"
        data-testid="arrangement-shortcuts-dialog"
        tabIndex={-1}
      >
        <div className="arrangement-shortcuts__head">
          <h2 className="arrangement-shortcuts__title">Keyboard shortcuts</h2>
          <button
            type="button"
            className="arrangement-shortcuts__close"
            data-testid="arrangement-shortcuts-close"
            aria-label="Close keyboard shortcuts"
            title="Close keyboard shortcuts (Esc)"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <p className="arrangement-shortcuts__note">
          Shortcuts are ignored while typing in an input or select, and while a
          dialog or menu is open.
        </p>
        <dl className="arrangement-shortcuts__list">
          {SHORTCUTS.map(([key, action]) => (
            <div key={key} className="arrangement-shortcuts__row">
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
