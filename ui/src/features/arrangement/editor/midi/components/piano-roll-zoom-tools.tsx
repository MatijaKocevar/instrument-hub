import type { ReactElement } from "react";

import { AB_BUTTON, cx } from "../../../../../ui";

interface PianoRollZoomToolsProps {
  readonly zoom: number;
  readonly ppq: number;
  readonly canZoomIn: boolean;
  readonly canZoomOut: boolean;
  readonly onZoomIn: () => void;
  readonly onZoomOut: () => void;
  readonly onZoomFit: () => void;
}

export function PianoRollZoomTools({
  zoom,
  ppq,
  canZoomIn,
  canZoomOut,
  onZoomIn,
  onZoomOut,
  onZoomFit,
}: PianoRollZoomToolsProps): ReactElement {
  return (
    <div
      className="ml-auto inline-flex min-w-[0] items-center gap-[4px] border-r border-[var(--ab-line)] pr-[6px] last:border-r-0 last:pr-0 max-[900px]:ml-0 midi-piano-roll__tool-group midi-piano-roll__tool-group--zoom"
      role="group"
      aria-label="Piano roll zoom"
    >
      <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] whitespace-nowrap midi-piano-roll__tool-label">
        Zoom
      </span>
      <button
        type="button"
        className={cx(
          AB_BUTTON,
          "min-w-[22px] midi-piano-roll__button midi-piano-roll__button--icon",
        )}
        data-testid="piano-roll-zoom-out"
        data-help="Zoom out the piano roll to see more of the clip."
        aria-label="Zoom out piano roll"
        disabled={!canZoomOut}
        onClick={onZoomOut}
      >
        −
      </button>
      <span
        className="min-w-[52px] text-center text-[9px] text-[var(--ab-text)] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] midi-piano-roll__zoom-label"
        data-testid="piano-roll-zoom-label"
        data-pixels-per-quarter={zoom}
      >
        {String(Math.round(zoom))} px/q
      </span>
      <button
        type="button"
        className={cx(
          AB_BUTTON,
          "min-w-[22px] midi-piano-roll__button midi-piano-roll__button--icon",
        )}
        data-testid="piano-roll-zoom-in"
        data-help="Zoom in on the piano roll for finer note editing."
        aria-label="Zoom in piano roll"
        disabled={!canZoomIn}
        onClick={onZoomIn}
      >
        +
      </button>
      <button
        type="button"
        className={cx(AB_BUTTON, "midi-piano-roll__button")}
        data-testid="piano-roll-zoom-fit"
        data-help="Fit the whole clip length into the piano roll viewport."
        title="Fit clip length to the editor viewport"
        onClick={onZoomFit}
      >
        Fit
      </button>
      <span className="text-[9px] text-[var(--ab-dim)] [font-family:var(--ih-mono)] whitespace-nowrap max-[900px]:hidden midi-piano-roll__tool-hint">
        {String(ppq)} PPQ
      </span>
    </div>
  );
}
