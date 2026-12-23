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
      className={`h-[21px] flex-none border px-[6px] text-[9px] font-bold uppercase tracking-[0.04em] leading-none cursor-pointer hover:border-[var(--ab-red)] hover:text-[var(--ab-text-bright)] disabled:cursor-not-allowed disabled:opacity-45 max-[900px]:px-[4px] arrangement-arm${armed ? " !border-[var(--ab-red)] !bg-[var(--ab-red)] !text-[#191919] hover:!border-[var(--ab-red)] hover:!text-[#191919] arrangement-arm--armed" : " border-[var(--ab-line-soft)] bg-transparent text-[var(--ab-text)]"}`}
      data-testid="arrangement-arm"
      data-track-index={trackIndex}
      data-track-id={trackId}
      data-armed={armed ? "true" : "false"}
      data-busy={busy ? "true" : "false"}
      data-disabled-reason={disabledReason ?? ""}
      aria-label={armed ? `Disarm ${trackName}` : `Arm ${trackName}`}
      aria-pressed={armed}
      title={title}
      data-help={title}
      disabled={disabled}
      onClick={onToggle}
    >
      {armed ? "Armed" : "Arm"}
    </button>
  );
}
