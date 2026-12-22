import type { ReactElement } from "react";

import type { ControlTransport } from "../../../api/client";
import type { TimeSignature } from "../timelineModel";
import { usePlayheadTick } from "../usePlayheadTick";
import { formatLoopSummary, positionAtTick } from "./transportModel";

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
      className="arrangement-position"
      data-testid="arrangement-position"
      data-tick={Math.round(tick)}
      data-playing={playing ? "true" : "false"}
      data-state={stateKey}
    >
      <div className="arrangement-position__top">
        <span
          className="arrangement-position__value"
          data-testid="arrangement-position-label"
          title="Bar . Beat . Sixteenth"
        >
          {position.label}
        </span>
        <span
          className={`arrangement-position__state arrangement-position__state--${stateKey}`}
          data-testid="arrangement-transport-state"
          data-state={stateKey}
        >
          {stateLabel}
        </span>
      </div>
      <span
        className="arrangement-position__loop"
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
