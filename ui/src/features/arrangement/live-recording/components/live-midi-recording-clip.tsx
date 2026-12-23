import type { CSSProperties, ReactElement } from "react";

import { withAlpha } from "../../utils/arrangement-model";
import { tickToPx } from "../../utils/timeline-model";
import type { LiveRecordingTrack } from "../../../../state/types/live-recording";
import { LiveMidiNotePreview } from "./live-midi-note-preview";

const LIVE_COLOUR = "#e05d5d";

export function LiveMidiRecordingClip({
  track,
  ppq,
  pixelsPerQuarter,
}: {
  readonly track: LiveRecordingTrack;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
}): ReactElement {
  const lengthTicks = Math.max(1, track.clipLengthTicks, track.liveLengthTicks);
  const left = tickToPx(track.clipStartTick, ppq, pixelsPerQuarter);
  const width = Math.max(4, tickToPx(lengthTicks, ppq, pixelsPerQuarter));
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
      className="cursor-pointer [touch-action:none] [&:active]:cursor-grabbing [.arrangement-lane--silent_&]:opacity-[0.62] absolute top-[6px] bottom-[6px] flex flex-col min-w-[4px] overflow-hidden [border:1px_solid_var(--clip-border)] rounded-[5px] [background:linear-gradient(_180deg,_var(--clip-bg-strong)_0%,_var(--clip-bg)_100%_)] text-[var(--ih-text-bright)] shadow-[0_1px_2px_rgb(0_0_0_/_35%)] text-left max-[900px]:top-[5px] max-[900px]:bottom-[5px] arrangement-clip z-[4] border-solid [border-color:#e05d5d] shadow-[0_0_0_1px_rgb(224_93_93_/_25%),_0_0_12px_rgb(224_93_93_/_26%)] pointer-events-none arrangement-clip--live arrangement-clip--midi"
      style={style}
      data-testid="arrangement-recording-clip"
      data-clip-type="midi"
      data-track-id={track.trackId}
      data-start-tick={track.clipStartTick}
      data-length-ticks={lengthTicks}
      data-live-length-ticks={track.liveLengthTicks}
      data-note-count={track.noteIds.length}
      data-live-feed="true"
      aria-label="Live MIDI recording take"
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
          M
        </span>
        <span className="overflow-hidden flex-[1] text-[var(--ih-text-bright)] text-[10px] font-semibold text-ellipsis whitespace-nowrap arrangement-clip__name">
          MIDI Take
        </span>
        <span className="[.arrangement-clip--live_&]:text-[#ffd6d6] flex-none text-[#f0c0c0] text-[8px] font-bold tracking-[0.04em] uppercase arrangement-clip__muted">
          REC
        </span>
      </div>
      <div className="relative flex-auto min-h-[0] p-[1px_2px_2px] text-[rgb(255_255_255_/_78%)] arrangement-clip__body">
        <LiveMidiNotePreview track={track} lengthTicks={lengthTicks} />
      </div>
    </div>
  );
}
