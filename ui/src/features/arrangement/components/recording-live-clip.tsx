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
    "--clip-bg": withAlpha(LIVE_COLOUR, 0.28),
    "--clip-bg-strong": withAlpha(LIVE_COLOUR, 0.42),
    "--clip-border": withAlpha(LIVE_COLOUR, 0.92),
  } as CSSProperties;

  return (
    <div
      ref={clipRef}
      className={`cursor-pointer [touch-action:none] [&:active]:cursor-grabbing [.arrangement-lane--silent_&]:opacity-[0.62] absolute top-[6px] bottom-[6px] flex flex-col min-w-[4px] overflow-hidden [border:1px_solid_var(--clip-border)] rounded-[5px] [background:linear-gradient(_180deg,_var(--clip-bg-strong)_0%,_var(--clip-bg)_100%_)] text-[var(--ih-text-bright)] shadow-[0_1px_2px_rgb(0_0_0_/_35%)] text-left [transition:filter_80ms_linear,_box-shadow_80ms_linear] [&:hover]:[filter:brightness(1.13)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent-bright)] [&:focus-visible]:outline-offset-[1px] max-[900px]:top-[5px] max-[900px]:bottom-[5px] motion-reduce:[transition:none] arrangement-clip z-[4] border-solid [border-color:#e05d5d] shadow-[0_0_0_1px_rgb(224_93_93_/_25%),_0_0_12px_rgb(224_93_93_/_26%)] pointer-events-none arrangement-clip--live ${variantClass("arrangement-clip--", clip.clipType)} arrangement-clip--${clip.clipType}`}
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
      <div className="flex items-center gap-[4px] h-[18px] flex-[0_0_18px] p-[0_5px] [background:linear-gradient(180deg,_rgb(0_0_0_/_20%),_transparent)] text-[10px] leading-[1] arrangement-clip__head">
        <span
          className="w-[6px] h-[6px] flex-none rounded-[999px] [background:#ff7b7b] shadow-[0_0_6px_rgb(224_93_93_/_85%)] animate-[arrangement-pulse_1s_ease-in-out_infinite] motion-reduce:animate-none arrangement-clip__rec-dot"
          aria-hidden="true"
        />
        <span
          className="inline-grid [place-items:center] w-[12px] h-[12px] flex-none [border:1px_solid_var(--clip-border)] rounded-[3px] [background:rgb(0_0_0_/_24%)] text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[8px] font-bold arrangement-clip__icon"
          aria-hidden="true"
        >
          {clip.clipType === "midi" ? "M" : "A"}
        </span>
        <span className="overflow-hidden flex-[1] text-[var(--ih-text-bright)] text-[10px] font-semibold text-ellipsis whitespace-nowrap arrangement-clip__name">
          {clip.clipType === "midi" ? "MIDI Take" : "Audio Take"}
        </span>
        <span className="[.arrangement-clip--live_&]:text-[#ffd6d6] flex-none text-[#f0c0c0] text-[8px] font-bold tracking-[0.04em] uppercase arrangement-clip__muted">
          REC
        </span>
      </div>
      <div className="relative flex-auto min-h-[0] p-[1px_2px_2px] text-[rgb(255_255_255_/_78%)] arrangement-clip__body">
        {clip.clipType === "midi" ? (
          <MidiClipPreview clip={clip.previewClip} />
        ) : (
          <div
            className="relative w-[100%] h-[100%] overflow-hidden arrangement-clip__preview text-[rgb(255_255_255_/_72%)] arrangement-clip__preview--audio"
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
