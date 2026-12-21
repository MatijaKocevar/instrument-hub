import type { ReactElement } from "react";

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
      className="midi-piano-roll__tool-group midi-piano-roll__tool-group--zoom"
      role="group"
      aria-label="Piano roll zoom"
    >
      <span className="midi-piano-roll__tool-label">Zoom</span>
      <button
        type="button"
        className="midi-piano-roll__button midi-piano-roll__button--icon"
        data-testid="piano-roll-zoom-out"
        aria-label="Zoom out piano roll"
        disabled={!canZoomOut}
        onClick={onZoomOut}
      >
        −
      </button>
      <span
        className="midi-piano-roll__zoom-label"
        data-testid="piano-roll-zoom-label"
        data-pixels-per-quarter={zoom}
      >
        {String(Math.round(zoom))} px/q
      </span>
      <button
        type="button"
        className="midi-piano-roll__button midi-piano-roll__button--icon"
        data-testid="piano-roll-zoom-in"
        aria-label="Zoom in piano roll"
        disabled={!canZoomIn}
        onClick={onZoomIn}
      >
        +
      </button>
      <button
        type="button"
        className="midi-piano-roll__button"
        data-testid="piano-roll-zoom-fit"
        title="Fit clip length to the editor viewport"
        onClick={onZoomFit}
      >
        Fit
      </button>
      <span className="midi-piano-roll__tool-hint">{String(ppq)} PPQ</span>
    </div>
  );
}
