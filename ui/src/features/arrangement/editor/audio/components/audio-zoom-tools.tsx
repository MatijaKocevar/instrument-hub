import type { ReactElement } from "react";

import { channelLabel } from "../../../utils/audio-waveform";

interface AudioZoomToolsProps {
  readonly zoom: number;
  readonly ppq: number;
  readonly channels: number | undefined;
  readonly canZoomIn: boolean;
  readonly canZoomOut: boolean;
  readonly onZoomIn: () => void;
  readonly onZoomOut: () => void;
  readonly onZoomFit: () => void;
}

export function AudioZoomTools({
  zoom,
  ppq,
  channels,
  canZoomIn,
  canZoomOut,
  onZoomIn,
  onZoomOut,
  onZoomFit,
}: AudioZoomToolsProps): ReactElement {
  return (
    <div
      className="inline-flex flex-wrap items-center gap-[4px] min-w-[0] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] audio-waveform-editor__tool-group ml-[auto] max-[900px]:ml-[0] audio-waveform-editor__tool-group--zoom"
      role="group"
      aria-label="Waveform zoom"
    >
      <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.06em] uppercase whitespace-nowrap audio-waveform-editor__tool-label">
        Zoom
      </span>
      <button
        type="button"
        className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed [.audio-waveform-editor\_\_placeholder_&]:pointer-events-auto audio-waveform-editor__button min-w-[22px] p-[1px_5px] text-[12px] leading-[1] audio-waveform-editor__button--icon"
        data-testid="audio-editor-zoom-out"
        aria-label="Zoom out waveform"
        disabled={!canZoomOut}
        onClick={onZoomOut}
      >
        −
      </button>
      <span
        className="min-w-[56px] text-[var(--ih-text)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-center audio-waveform-editor__zoom-label"
        data-testid="audio-editor-zoom-label"
        data-pixels-per-quarter={zoom}
      >
        {String(Math.round(zoom))} px/q
      </span>
      <button
        type="button"
        className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed [.audio-waveform-editor\_\_placeholder_&]:pointer-events-auto audio-waveform-editor__button min-w-[22px] p-[1px_5px] text-[12px] leading-[1] audio-waveform-editor__button--icon"
        data-testid="audio-editor-zoom-in"
        aria-label="Zoom in waveform"
        disabled={!canZoomIn}
        onClick={onZoomIn}
      >
        +
      </button>
      <button
        type="button"
        className="min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed [.audio-waveform-editor\_\_placeholder_&]:pointer-events-auto audio-waveform-editor__button"
        data-testid="audio-editor-zoom-fit"
        title="Fit clip length to the editor viewport"
        onClick={onZoomFit}
      >
        Fit
      </button>
      <span className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] whitespace-nowrap max-[900px]:text-[8px] audio-waveform-editor__tool-hint">
        {String(ppq)} PPQ
      </span>
      <span
        className="p-[1px_5px] [border:1px_solid_var(--ih-border)] rounded-[999px] text-[var(--ih-muted)] text-[9px] whitespace-nowrap audio-waveform-editor__channel-badge"
        data-testid="audio-editor-channels"
        data-channels={channels ?? ""}
      >
        {channelLabel(channels)}
      </span>
    </div>
  );
}
