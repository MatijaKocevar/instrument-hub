import { variantClass } from "../../../class-variants";
import type { ReactElement } from "react";

import type { ControlAudioState } from "../../../api/client";
import { deviceLabel } from "../utils/model";

interface AudioSettingsHeaderProps {
  readonly audio: ControlAudioState | null;
}

export function AudioSettingsHeader({
  audio,
}: AudioSettingsHeaderProps): ReactElement {
  if (audio === null) {
    return (
      <header className="flex flex-wrap items-start justify-between gap-[var(--ih-space-2)] pb-[var(--ih-space-3)] [border-bottom:1px_solid_var(--ih-border)] audio-settings__header">
        <h2 className="m-[0] text-[var(--ih-text-bright)] text-[18px] font-semibold audio-settings__title">
          Audio settings
        </h2>
        <span
          className="[border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[2px_7px] [background:var(--ih-panel)] text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[11px] whitespace-nowrap max-[900px]:whitespace-normal max-[900px]:[overflow-wrap:anywhere] audio-settings__status"
          data-testid="audio-status"
        >
          Loading
        </span>
      </header>
    );
  }

  return (
    <header className="flex flex-wrap items-start justify-between gap-[var(--ih-space-2)] pb-[var(--ih-space-3)] [border-bottom:1px_solid_var(--ih-border)] audio-settings__header">
      <div>
        <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase audio-settings__eyebrow">
          Engine
        </p>
        <h2 className="m-[0] text-[var(--ih-text-bright)] text-[18px] font-semibold audio-settings__title">
          Audio settings
        </h2>
      </div>
      <span
        className={`[border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[2px_7px] [background:var(--ih-panel)] text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[11px] whitespace-nowrap max-[900px]:whitespace-normal max-[900px]:[overflow-wrap:anywhere] audio-settings__status ${variantClass("audio-settings__status--", audio.open ? "open" : "closed")} audio-settings__status--${audio.open ? "open" : "closed"}`}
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
