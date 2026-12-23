import type { ReactElement } from "react";

import { AB_BUTTON, cx } from "../../../../../ui";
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
      className="ml-auto inline-flex min-w-[0] flex-wrap items-center gap-[4px] border-r border-[var(--ab-line)] pr-[6px] last:border-r-0 last:pr-0 max-[900px]:ml-0 audio-waveform-editor__tool-group audio-waveform-editor__tool-group--zoom"
      role="group"
      aria-label="Waveform zoom"
    >
      <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] whitespace-nowrap audio-waveform-editor__tool-label">
        Zoom
      </span>
      <button
        type="button"
        className={cx(
          AB_BUTTON,
          "min-w-[22px] audio-waveform-editor__button audio-waveform-editor__button--icon",
        )}
        data-testid="audio-editor-zoom-out"
        data-help="Zoom out the waveform to see more of the clip."
        aria-label="Zoom out waveform"
        disabled={!canZoomOut}
        onClick={onZoomOut}
      >
        −
      </button>
      <span
        className="min-w-[52px] text-center text-[9px] text-[var(--ab-text)] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] audio-waveform-editor__zoom-label"
        data-testid="audio-editor-zoom-label"
        data-pixels-per-quarter={zoom}
      >
        {String(Math.round(zoom))} px/q
      </span>
      <button
        type="button"
        className={cx(
          AB_BUTTON,
          "min-w-[22px] audio-waveform-editor__button audio-waveform-editor__button--icon",
        )}
        data-testid="audio-editor-zoom-in"
        data-help="Zoom in on the waveform for finer editing."
        aria-label="Zoom in waveform"
        disabled={!canZoomIn}
        onClick={onZoomIn}
      >
        +
      </button>
      <button
        type="button"
        className={cx(AB_BUTTON, "audio-waveform-editor__button")}
        data-testid="audio-editor-zoom-fit"
        data-help="Fit the whole clip length into the editor viewport."
        title="Fit clip length to the editor viewport"
        onClick={onZoomFit}
      >
        Fit
      </button>
      <span className="text-[9px] text-[var(--ab-dim)] [font-family:var(--ih-mono)] whitespace-nowrap audio-waveform-editor__tool-hint">
        {String(ppq)} PPQ
      </span>
      <span
        className="inline-flex h-[16px] items-center border border-[var(--ab-line)] bg-[var(--ab-row)] px-[4px] text-[9px] text-[var(--ab-muted)] whitespace-nowrap audio-waveform-editor__channel-badge"
        data-testid="audio-editor-channels"
        data-channels={channels ?? ""}
      >
        {channelLabel(channels)}
      </span>
    </div>
  );
}
