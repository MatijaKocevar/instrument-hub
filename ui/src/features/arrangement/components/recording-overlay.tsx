import { variantClass } from "../../../class-variants";
import type { ReactElement } from "react";

import type {
  ControlRecordingState,
  ControlTransport,
} from "../../../api/client";
import {
  formatRecordingDuration,
  type RecordingPhase,
} from "../utils/recording-model";

interface RecordingOverlayProps {
  readonly phase: RecordingPhase;
  readonly recording: ControlRecordingState | null;
  readonly transport: ControlTransport | null;
  readonly ppq: number;
  readonly bpm: number;
}

export function RecordingOverlay({
  phase,
  recording,
  transport,
  ppq,
  bpm,
}: RecordingOverlayProps): ReactElement | null {
  if (phase !== "count-in" && phase !== "recording" && phase !== "finalizing")
    return null;

  const lengthTicks = recording?.lengthTicks ?? 0;
  const beatsRemaining =
    recording?.countInBeatsRemaining ?? transport?.countInBeatsRemaining ?? 0;
  const barsRemaining = recording?.countInBarsRemaining ?? 0;
  const timer = formatRecordingDuration(lengthTicks, ppq, bpm);
  const loopEnabled =
    recording?.loopEnabled === true || transport?.loop.enabled === true;

  return (
    <div
      className={`pointer-events-none absolute left-[50%] top-[calc(var(--arrangement-ruler-height)_+_5px)] z-[14] inline-flex max-w-[calc(100%_-_16px)] items-center gap-[6px] whitespace-nowrap border border-[var(--ab-red)] bg-[var(--ab-deep)] px-[8px] py-[2px] text-[var(--ab-red)] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] [transform:translateX(-50%)] arrangement-recording-overlay ${variantClass("arrangement-recording-overlay--", phase)} arrangement-recording-overlay--${phase}`}
      data-testid="arrangement-recording-overlay"
      data-phase={phase}
      data-count-in-beats={beatsRemaining}
      data-length-ticks={lengthTicks}
      data-timer={timer}
      data-loop={loopEnabled ? "true" : "false"}
      role="status"
      aria-live="polite"
    >
      {phase === "count-in" ? (
        <>
          <span className="text-[10px] font-bold uppercase tracking-[0.08em] [font-family:var(--ih-font)] arrangement-recording-overlay__label">
            Count-in
          </span>
          <span
            className="text-[15px] font-bold leading-none arrangement-recording-overlay__big"
            data-testid="arrangement-count-in-beats"
          >
            {beatsRemaining > 0
              ? String(beatsRemaining)
              : barsRemaining > 0
                ? String(barsRemaining)
                : "…"}
          </span>
          <span className="text-[9px] opacity-[0.75] [font-family:var(--ih-font)] arrangement-recording-overlay__sub">
            {barsRemaining > 0
              ? `${String(barsRemaining)} bar${barsRemaining === 1 ? "" : "s"} left`
              : "Get ready…"}
          </span>
        </>
      ) : phase === "recording" ? (
        <>
          <span
            className="h-[7px] w-[7px] rounded-[999px] bg-[var(--ab-red)] animate-[arrangement-pulse_1s_ease-in-out_infinite] motion-reduce:animate-none arrangement-recording-overlay__dot"
            aria-hidden="true"
          />
          <span className="text-[10px] font-bold uppercase tracking-[0.08em] [font-family:var(--ih-font)] arrangement-recording-overlay__label">
            REC
          </span>
          <span
            className="text-[11px] font-bold arrangement-recording-overlay__timer"
            data-testid="arrangement-recording-timer"
          >
            {timer}
          </span>
          {loopEnabled ? (
            <span className="border border-[var(--ab-orange)] px-[3px] text-[8px] font-bold tracking-[0.06em] text-[var(--ab-orange)] [font-family:var(--ih-font)] arrangement-recording-overlay__tag">
              LOOP
            </span>
          ) : null}
        </>
      ) : (
        <>
          <span
            className="h-[9px] w-[9px] rounded-[999px] border-2 border-[rgb(255_196_61_/_35%)] border-t-[var(--ab-yellow)] animate-[arrangement-spin_0.8s_linear_infinite] motion-reduce:animate-none arrangement-recording-overlay__spinner"
            aria-hidden="true"
          />
          <span className="text-[10px] font-bold uppercase tracking-[0.08em] [font-family:var(--ih-font)] arrangement-recording-overlay__label">
            Finalizing
          </span>
          <span className="text-[9px] opacity-[0.75] [font-family:var(--ih-font)] arrangement-recording-overlay__sub">
            Writing clips and media…
          </span>
        </>
      )}
    </div>
  );
}
