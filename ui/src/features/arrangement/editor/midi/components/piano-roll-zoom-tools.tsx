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
      className="inline-flex items-center gap-[4px] min-w-[0] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] midi-piano-roll__tool-group ml-[auto] max-[900px]:ml-[0] midi-piano-roll__tool-group--zoom"
      role="group"
      aria-label="Piano roll zoom"
    >
      <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.06em] uppercase whitespace-nowrap midi-piano-roll__tool-label">
        Zoom
      </span>
      <button
        type="button"
        className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed midi-piano-roll__button min-w-[22px] p-[1px_5px] text-[12px] leading-[1] midi-piano-roll__button--icon"
        data-testid="piano-roll-zoom-out"
        aria-label="Zoom out piano roll"
        disabled={!canZoomOut}
        onClick={onZoomOut}
      >
        −
      </button>
      <span
        className="min-w-[56px] text-[var(--ih-text)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-center midi-piano-roll__zoom-label"
        data-testid="piano-roll-zoom-label"
        data-pixels-per-quarter={zoom}
      >
        {String(Math.round(zoom))} px/q
      </span>
      <button
        type="button"
        className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed midi-piano-roll__button min-w-[22px] p-[1px_5px] text-[12px] leading-[1] midi-piano-roll__button--icon"
        data-testid="piano-roll-zoom-in"
        aria-label="Zoom in piano roll"
        disabled={!canZoomIn}
        onClick={onZoomIn}
      >
        +
      </button>
      <button
        type="button"
        className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed midi-piano-roll__button"
        data-testid="piano-roll-zoom-fit"
        title="Fit clip length to the editor viewport"
        onClick={onZoomFit}
      >
        Fit
      </button>
      <span className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] whitespace-nowrap max-[900px]:hidden midi-piano-roll__tool-hint">
        {String(ppq)} PPQ
      </span>
    </div>
  );
}
