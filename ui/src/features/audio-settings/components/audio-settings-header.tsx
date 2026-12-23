import { variantClass } from "../../../class-variants";
import type { ReactElement } from "react";

import type { ControlAudioState } from "../../../api/client";
import { deviceLabel } from "../utils/model";

interface AudioSettingsHeaderProps {
  readonly audio: ControlAudioState | null;
}

const STATUS_BASE =
  "inline-flex h-[20px] items-center border px-[6px] text-[10px] [font-family:var(--ih-mono)] whitespace-nowrap max-[900px]:h-auto max-[900px]:whitespace-normal max-[900px]:[overflow-wrap:anywhere] audio-settings__status";

export function AudioSettingsHeader({
  audio,
}: AudioSettingsHeaderProps): ReactElement {
  if (audio === null) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-[6px_8px] border-b border-[var(--ab-line)] pb-[6px] audio-settings__header">
        <h2 className="m-0 text-[13px] font-bold leading-[1.2] text-[var(--ab-text-bright)] audio-settings__title">
          Audio settings
        </h2>
        <span
          className={`${STATUS_BASE} border-[var(--ab-line)] bg-[var(--ab-stage)] text-[var(--ab-muted)]`}
          data-testid="audio-status"
        >
          Loading
        </span>
      </header>
    );
  }

  return (
    <header className="flex flex-wrap items-center justify-between gap-[6px_8px] border-b border-[var(--ab-line)] pb-[6px] audio-settings__header">
      <div>
        <p className="m-0 mb-[1px] text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--ab-muted)] audio-settings__eyebrow">
          Engine
        </p>
        <h2 className="m-0 text-[13px] font-bold leading-[1.2] text-[var(--ab-text-bright)] audio-settings__title">
          Audio settings
        </h2>
      </div>
      <span
        className={`${STATUS_BASE} ${variantClass("audio-settings__status--", audio.open ? "open" : "closed")} audio-settings__status--${audio.open ? "open" : "closed"}`}
        data-testid="audio-status"
        data-open={audio.open}
      >
        {audio.open
          ? `Open · ${deviceLabel(audio.deviceType, audio.deviceName)}`
          : "Device closed"}
      </span>
    </header>
  );
}
