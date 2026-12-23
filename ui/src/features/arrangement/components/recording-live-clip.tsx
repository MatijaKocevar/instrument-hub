import { variantClass } from "../../../class-variants";
import type { CSSProperties, ReactElement } from "react";

import { useLiveClipWidth } from "../hooks/use-live-clip-width";
import { withAlpha } from "../utils/arrangement-model";
import { MidiClipPreview } from "./midi-clip-preview";
import type { LiveRecordingClip } from "../utils/recording-model";
import { tickToPx } from "../utils/timeline-model";

interface RecordingLiveClipProps {
  readonly clip: LiveRecordingClip;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly live: boolean;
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
  live,
}: RecordingLiveClipProps): ReactElement {
  const left = tickToPx(clip.startTick, ppq, pixelsPerQuarter);
  const width = Math.max(4, tickToPx(clip.lengthTicks, ppq, pixelsPerQuarter));
  const clipRef = useLiveClipWidth({
    live,
    ppq,
    pixelsPerQuarter,
    startTick: clip.startTick,
    lengthTicks: clip.lengthTicks,
  });
  const style = {
    left,
    width,
    "--clip-colour": LIVE_COLOUR,
    "--clip-bg": withAlpha(LIVE_COLOUR, 0.88),
    "--clip-bg-strong": LIVE_COLOUR,
    "--clip-border": withAlpha(LIVE_COLOUR, 1),
    "--clip-text": "#191919",
  } as CSSProperties;

  return (
    <div
      ref={clipRef}
      className={`pointer-events-none absolute top-[5px] bottom-[5px] z-[4] flex min-w-[4px] flex-col overflow-hidden rounded-[2px] border border-solid [border-color:var(--ab-red)] [background:var(--clip-bg)] text-[#191919] max-[900px]:top-[4px] max-[900px]:bottom-[4px] arrangement-clip arrangement-clip--live ${variantClass("arrangement-clip--", clip.clipType)} arrangement-clip--${clip.clipType}`}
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
      <div className="flex h-[16px] flex-[0_0_16px] items-center gap-[3px] border-b border-[rgb(25_25_25_/_28%)] px-[4px] text-[10px] leading-none arrangement-clip__head">
        <span
          className="h-[6px] w-[6px] flex-none rounded-[999px] bg-[var(--ab-red)] animate-[arrangement-pulse_1s_ease-in-out_infinite] motion-reduce:animate-none arrangement-clip__rec-dot"
          aria-hidden="true"
        />
        <span
          className="inline-grid h-[11px] w-[11px] flex-none place-items-center border border-[rgb(25_25_25_/_50%)] bg-[rgb(25_25_25_/_22%)] text-[8px] font-bold [font-family:var(--ih-mono)] arrangement-clip__icon"
          aria-hidden="true"
        >
          {clip.clipType === "midi" ? "M" : "A"}
        </span>
        <span className="flex-[1] overflow-hidden text-ellipsis whitespace-nowrap text-[10px] font-bold arrangement-clip__name">
          {clip.clipType === "midi" ? "MIDI Take" : "Audio Take"}
        </span>
        <span className="flex-none text-[8px] font-bold uppercase tracking-[0.04em] arrangement-clip__muted">
          REC
        </span>
      </div>
      <div className="relative min-h-[0] flex-auto p-[1px_2px_2px] text-[var(--clip-text,#191919)] arrangement-clip__body">
        {clip.clipType === "midi" ? (
          <MidiClipPreview clip={clip.previewClip} />
        ) : (
          <div
            className="relative w-[100%] h-[100%] overflow-hidden arrangement-clip__preview text-[var(--clip-text,#191919)] opacity-[0.72] arrangement-clip__preview--audio"
            data-testid="clip-live-audio-preview"
          >
            <svg
              className="block w-[100%] h-[100%] arrangement-clip__svg"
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
