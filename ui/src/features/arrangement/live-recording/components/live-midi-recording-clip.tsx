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
    "--clip-bg": withAlpha(LIVE_COLOUR, 0.88),
    "--clip-bg-strong": LIVE_COLOUR,
    "--clip-border": withAlpha(LIVE_COLOUR, 1),
    "--clip-text": "#191919",
  } as CSSProperties;

  return (
    <div
      className="pointer-events-none absolute top-[5px] bottom-[5px] z-[4] flex min-w-[4px] flex-col overflow-hidden rounded-[2px] border border-solid [border-color:var(--ab-red)] [background:var(--clip-bg)] text-[#191919] max-[900px]:top-[4px] max-[900px]:bottom-[4px] arrangement-clip arrangement-clip--live arrangement-clip--midi"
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
      <div className="flex h-[16px] flex-[0_0_16px] items-center gap-[3px] border-b border-[rgb(25_25_25_/_28%)] px-[4px] text-[10px] leading-none arrangement-clip__head">
        <span
          className="h-[6px] w-[6px] flex-none rounded-[999px] bg-[var(--ab-red)] animate-[arrangement-pulse_1s_ease-in-out_infinite] motion-reduce:animate-none arrangement-clip__rec-dot"
          aria-hidden="true"
        />
        <span
          className="inline-grid h-[11px] w-[11px] flex-none place-items-center border border-[rgb(25_25_25_/_50%)] bg-[rgb(25_25_25_/_22%)] text-[8px] font-bold [font-family:var(--ih-mono)] arrangement-clip__icon"
          aria-hidden="true"
        >
          M
        </span>
        <span className="flex-[1] overflow-hidden text-ellipsis whitespace-nowrap text-[10px] font-bold arrangement-clip__name">
          MIDI Take
        </span>
        <span className="flex-none text-[8px] font-bold uppercase tracking-[0.04em] arrangement-clip__muted">
          REC
        </span>
      </div>
      <div className="relative min-h-[0] flex-auto p-[1px_2px_2px] text-[var(--clip-text,#191919)] arrangement-clip__body">
        <LiveMidiNotePreview track={track} lengthTicks={lengthTicks} />
      </div>
    </div>
  );
}
