import type { ReactElement } from "react";

import { channelLabel } from "../../model/audioWaveform";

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
      className="audio-waveform-editor__tool-group audio-waveform-editor__tool-group--zoom"
      role="group"
      aria-label="Waveform zoom"
    >
      <span className="audio-waveform-editor__tool-label">Zoom</span>
      <button
        type="button"
        className="audio-waveform-editor__button audio-waveform-editor__button--icon"
        data-testid="audio-editor-zoom-out"
        aria-label="Zoom out waveform"
        disabled={!canZoomOut}
        onClick={onZoomOut}
      >
        −
      </button>
      <span
        className="audio-waveform-editor__zoom-label"
        data-testid="audio-editor-zoom-label"
        data-pixels-per-quarter={zoom}
      >
        {String(Math.round(zoom))} px/q
      </span>
      <button
        type="button"
        className="audio-waveform-editor__button audio-waveform-editor__button--icon"
        data-testid="audio-editor-zoom-in"
        aria-label="Zoom in waveform"
        disabled={!canZoomIn}
        onClick={onZoomIn}
      >
        +
      </button>
      <button
        type="button"
        className="audio-waveform-editor__button"
        data-testid="audio-editor-zoom-fit"
        title="Fit clip length to the editor viewport"
        onClick={onZoomFit}
      >
        Fit
      </button>
      <span className="audio-waveform-editor__tool-hint">
        {String(ppq)} PPQ
      </span>
      <span
        className="audio-waveform-editor__channel-badge"
        data-testid="audio-editor-channels"
        data-channels={channels ?? ""}
      >
        {channelLabel(channels)}
      </span>
    </div>
  );
}
