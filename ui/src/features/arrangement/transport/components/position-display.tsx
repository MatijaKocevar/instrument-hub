import { variantClass } from "../../../../class-variants";
import type { ReactElement } from "react";

import type { ControlTransport } from "../../../../api/client";
import type { TimeSignature } from "../../utils/timeline-model";
import { usePlayheadTick } from "../../hooks/use-playhead-tick";
import { formatLoopSummary, positionAtTick } from "../utils/transport-model";

interface PositionDisplayProps {
  readonly transport: ControlTransport | null;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly recordingState: string;
}

export function PositionDisplay({
  transport,
  ppq,
  timeSignature,
  recordingState,
}: PositionDisplayProps): ReactElement {
  const tick = usePlayheadTick(transport, ppq, 50);
  const position = positionAtTick(tick, ppq, timeSignature);
  const playing = transport?.playing === true;
  const countingIn = transport?.countingIn === true;
  const recordingActive = transport?.recording === true;
  const finalizing = recordingState === "finalizing";
  const activeRecording =
    recordingActive ||
    recordingState === "recording" ||
    recordingState === "count-in";
  const countingInState = countingIn || recordingState === "count-in";
  const stateKey =
    recordingState === "error"
      ? "error"
      : finalizing
        ? "finalizing"
        : countingInState
          ? "count-in"
          : activeRecording
            ? "recording"
            : playing
              ? "playing"
              : "stopped";
  let stateLabel = "Stopped";

  if (stateKey === "error") stateLabel = "Recording error";
  else if (stateKey === "finalizing") stateLabel = "Finalizing recording";
  else if (stateKey === "count-in") {
    const beats = transport?.countInBeatsRemaining ?? 0;

    stateLabel = beats > 0 ? `Count-in · ${String(beats)} beats` : "Count-in";
  } else if (stateKey === "recording") stateLabel = "Recording";
  else if (stateKey === "playing") stateLabel = "Playing";

  return (
    <div
      className="flex flex-col gap-[2px] min-w-[148px] p-[2px_8px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] max-[900px]:min-w-[128px] arrangement-position"
      data-testid="arrangement-position"
      data-tick={Math.round(tick)}
      data-playing={playing ? "true" : "false"}
      data-state={stateKey}
    >
      <div className="flex items-baseline gap-[7px] arrangement-position__top">
        <span
          className="text-[var(--ih-text-bright)] text-[16px] font-bold tracking-[0.02em] leading-[1.1] arrangement-position__value"
          data-testid="arrangement-position-label"
          title="Bar . Beat . Sixteenth"
        >
          {position.label}
        </span>
        <span
          className={`overflow-hidden text-[var(--ih-muted)] [font-family:var(--ih-font)] text-[10px] font-semibold text-ellipsis whitespace-nowrap arrangement-position__state ${variantClass("arrangement-position__state--", stateKey)} arrangement-position__state--${stateKey}`}
          data-testid="arrangement-transport-state"
          data-state={stateKey}
        >
          {stateLabel}
        </span>
      </div>
      <span
        className="overflow-hidden text-[var(--ih-muted)] text-[9px] leading-[1.1] text-ellipsis whitespace-nowrap arrangement-position__loop"
        data-testid="arrangement-loop-summary"
        data-loop-enabled={transport?.loop.enabled === true ? "true" : "false"}
        data-loop-start={transport?.loop.startTick ?? 0}
        data-loop-end={transport?.loop.endTick ?? 0}
        title="Loop region"
      >
        {formatLoopSummary(transport?.loop, ppq, timeSignature)}
      </span>
    </div>
  );
}
