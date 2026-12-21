import type { ReactElement } from "react";

interface TrackArmButtonProps {
  readonly trackIndex: number;
  readonly trackId: string;
  readonly trackName: string;
  readonly armed: boolean;
  readonly busy: boolean;
  readonly disabledReason: string | null;
  readonly onToggle: () => void;
}

export function TrackArmButton({
  trackIndex,
  trackId,
  trackName,
  armed,
  busy,
  disabledReason,
  onToggle,
}: TrackArmButtonProps): ReactElement {
  const disabled = disabledReason !== null || busy;
  const title =
    disabledReason ??
    (armed ? `Disarm ${trackName}` : `Arm ${trackName} for recording`);

  return (
    <button
      type="button"
      className={`arrangement-arm${armed ? " arrangement-arm--armed" : ""}`}
      data-testid="arrangement-arm"
      data-track-index={trackIndex}
      data-track-id={trackId}
      data-armed={armed ? "true" : "false"}
      data-busy={busy ? "true" : "false"}
      data-disabled-reason={disabledReason ?? ""}
      aria-label={armed ? `Disarm ${trackName}` : `Arm ${trackName}`}
      aria-pressed={armed}
      title={title}
      disabled={disabled}
      onClick={onToggle}
    >
      {armed ? "Armed" : "Arm"}
    </button>
  );
}
