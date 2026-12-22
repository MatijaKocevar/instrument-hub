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
      className={`absolute top-[calc(var(--arrangement-ruler-height)_+_10px)] left-[50%] z-[14] inline-flex items-center gap-[7px] max-w-[calc(100%_-_24px)] p-[6px_12px] [border:1px_solid_rgb(224_93_93_/_70%)] rounded-[999px] [background:rgb(26_18_18_/_92%)] text-[#ffd6d6] shadow-[0_4px_16px_rgb(0_0_0_/_45%)] [transform:translateX(-50%)] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] pointer-events-none whitespace-nowrap arrangement-recording-overlay ${variantClass("arrangement-recording-overlay--", phase)} arrangement-recording-overlay--${phase}`}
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
          <span className="[font-family:var(--ih-font)] text-[11px] font-bold tracking-[0.08em] uppercase arrangement-recording-overlay__label">
            Count-in
          </span>
          <span
            className="text-[20px] font-bold leading-[1] arrangement-recording-overlay__big"
            data-testid="arrangement-count-in-beats"
          >
            {beatsRemaining > 0
              ? String(beatsRemaining)
              : barsRemaining > 0
                ? String(barsRemaining)
                : "…"}
          </span>
          <span className="text-[rgb(240_215_159_/_75%)] [font-family:var(--ih-font)] text-[10px] arrangement-recording-overlay__sub">
            {barsRemaining > 0
              ? `${String(barsRemaining)} bar${barsRemaining === 1 ? "" : "s"} left`
              : "Get ready…"}
          </span>
        </>
      ) : phase === "recording" ? (
        <>
          <span
            className="w-[9px] h-[9px] rounded-[999px] [background:#ff6b6b] shadow-[0_0_9px_rgb(255_107_107_/_85%)] animate-[arrangement-pulse_1s_ease-in-out_infinite] motion-reduce:animate-none arrangement-recording-overlay__dot"
            aria-hidden="true"
          />
          <span className="[font-family:var(--ih-font)] text-[11px] font-bold tracking-[0.08em] uppercase arrangement-recording-overlay__label">
            REC
          </span>
          <span
            className="text-[14px] font-bold arrangement-recording-overlay__timer"
            data-testid="arrangement-recording-timer"
          >
            {timer}
          </span>
          {loopEnabled ? (
            <span className="p-[1px_4px] [border:1px_solid_rgb(240_205_142_/_45%)] rounded-[3px] text-[#f0cd8e] [font-family:var(--ih-font)] text-[8px] font-bold tracking-[0.06em] arrangement-recording-overlay__tag">
              LOOP
            </span>
          ) : null}
        </>
      ) : (
        <>
          <span
            className="w-[11px] h-[11px] [border:2px_solid_rgb(232_207_151_/_35%)] [border-top-color:var(--ih-warning-text)] rounded-[999px] animate-[arrangement-spin_0.8s_linear_infinite] motion-reduce:animate-none arrangement-recording-overlay__spinner"
            aria-hidden="true"
          />
          <span className="[font-family:var(--ih-font)] text-[11px] font-bold tracking-[0.08em] uppercase arrangement-recording-overlay__label">
            Finalizing
          </span>
          <span className="text-[rgb(240_215_159_/_75%)] [font-family:var(--ih-font)] text-[10px] arrangement-recording-overlay__sub">
            Writing clips and media…
          </span>
        </>
      )}
    </div>
  );
}
