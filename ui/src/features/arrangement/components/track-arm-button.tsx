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
      className={`flex-none h-[23px] p-[1px_7px] [border:1px_dashed_var(--ih-border-strong)] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[9px] font-semibold tracking-[0.04em] uppercase cursor-pointer [&:hover:not(:disabled)]:[border-color:#e05d5d] [&:hover:not(:disabled)]:text-[#f2c4c4] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.45] max-[900px]:p-[1px_5px] arrangement-arm${armed ? " border-solid [border-color:#e05d5d] [background:var(--ih-danger-soft)] text-[#ffd6d6] shadow-[0_0_8px_rgb(217_97_97_/_35%)] arrangement-arm--armed" : ""}`}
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
