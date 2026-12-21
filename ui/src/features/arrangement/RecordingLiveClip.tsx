import type { CSSProperties, ReactElement } from "react";

import { withAlpha } from "./arrangementModel";
import { MidiClipPreview } from "./MidiClipPreview";
import type { LiveRecordingClip } from "./recordingModel";
import { tickToPx } from "./timelineModel";

interface RecordingLiveClipProps {
  readonly clip: LiveRecordingClip;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
}

const LIVE_COLOUR = "#e05d5d";
const BAR_COUNT = 24;

function liveAudioBars(level: number): ReactElement[] {
  const amplitude = Math.max(0.08, Math.min(1, level));

  return Array.from({ length: BAR_COUNT }, (_, index) => {
    const height =
      Math.max(0.12, Math.abs(Math.sin((index + 1) * 0.7)) * amplitude) * 18;

    return (
      <rect
        key={index}
        x={(index / BAR_COUNT) * 100 + 0.4}
        y={12 - height / 2}
        width={100 / BAR_COUNT - 0.8}
        height={height}
        rx={0.5}
        fill="currentColor"
      />
    );
  });
}

export function RecordingLiveClip({
  clip,
  ppq,
  pixelsPerQuarter,
}: RecordingLiveClipProps): ReactElement {
  const left = tickToPx(clip.startTick, ppq, pixelsPerQuarter);
  const width = Math.max(4, tickToPx(clip.lengthTicks, ppq, pixelsPerQuarter));
  const style = {
    left,
    width,
    "--clip-colour": LIVE_COLOUR,
    "--clip-bg": withAlpha(LIVE_COLOUR, 0.28),
    "--clip-bg-strong": withAlpha(LIVE_COLOUR, 0.42),
    "--clip-border": withAlpha(LIVE_COLOUR, 0.92),
  } as CSSProperties;

  return (
    <div
      className={`arrangement-clip arrangement-clip--live arrangement-clip--${clip.clipType}`}
      style={style}
      data-testid="arrangement-recording-clip"
      data-clip-type={clip.clipType}
      data-track-id={clip.trackId}
      data-start-tick={clip.startTick}
      data-length-ticks={clip.lengthTicks}
      data-live-length-ticks={clip.liveLengthTicks}
      data-note-count={clip.noteCount}
      data-audio-level={clip.audioLevel.toFixed(3)}
      data-glitch={clip.glitch ? "true" : "false"}
      aria-label={`Live ${clip.clipType} recording take`}
    >
      <div className="arrangement-clip__head">
        <span className="arrangement-clip__rec-dot" aria-hidden="true" />
        <span className="arrangement-clip__icon" aria-hidden="true">
          {clip.clipType === "midi" ? "M" : "A"}
        </span>
        <span className="arrangement-clip__name">
          {clip.clipType === "midi" ? "MIDI Take" : "Audio Take"}
        </span>
        <span className="arrangement-clip__muted">REC</span>
      </div>
      <div className="arrangement-clip__body">
        {clip.clipType === "midi" && clip.previewClip !== null ? (
          <MidiClipPreview clip={clip.previewClip} />
        ) : (
          <div
            className="arrangement-clip__preview arrangement-clip__preview--audio"
            data-testid="clip-live-audio-preview"
          >
            <svg
              className="arrangement-clip__svg"
              viewBox="0 0 100 24"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {liveAudioBars(clip.audioLevel)}
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
