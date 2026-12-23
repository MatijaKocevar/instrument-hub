import { variantClass } from "../../../class-variants";
import type { ReactElement } from "react";

import type { RemoteConnection } from "../utils/model";
import { contrastLabel, type RemoteContrast } from "../utils/theme";
import type { WakeLockStatus } from "../types/wake-lock-types";

const CONNECTION_LABEL: Record<RemoteConnection, string> = {
  idle: "Idle",
  connecting: "Connecting",
  ready: "Live",
  offline: "Offline",
};

export interface RemoteHeaderProps {
  readonly applicationName: string;
  readonly connection: RemoteConnection;
  readonly contrast: RemoteContrast;
  readonly wakeLock: WakeLockStatus;
  readonly onToggleContrast: (() => void) | undefined;
  readonly onOpenMidi: (() => void) | undefined;
  readonly midiOn: boolean;
}

export function RemoteHeader({
  applicationName,
  connection,
  contrast,
  wakeLock,
  onToggleContrast,
  onOpenMidi,
  midiOn,
}: RemoteHeaderProps): ReactElement {
  return (
    <header className="flex items-center justify-between flex-wrap gap-[var(--ih-space-2)] min-w-[0] pb-[var(--ih-space-2)] [border-bottom:1px_solid_var(--remote-line)] remote__header">
      <div className="min-w-[0] remote__heading">
        <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[11px] font-bold tracking-[0.12em] uppercase [.remote[data-contrast=high]_&]:text-[#ffffff] remote__eyebrow">
          Stage remote
        </p>
        <h1 className="m-[0] text-[var(--ih-text-bright)] text-[clamp(18px,_2.4vw,_22px)] font-semibold tracking-[0] leading-[1.15] [overflow-wrap:anywhere] [.remote[data-contrast=high]_&]:text-[#ffffff] remote__title">
          {applicationName}
        </h1>
      </div>

      <div className="flex items-center justify-end flex-wrap gap-[var(--ih-space-1)] min-w-[0] remote__header-actions">
        {wakeLock === "active" ? (
          <span
            className="inline-flex items-center gap-[var(--ih-space-1)] p-[2px_6px] [border:1px_solid_var(--ih-success)] rounded-[var(--ih-radius-sm)] [background:var(--ih-success-soft)] text-[var(--ih-success)] text-[11px] font-bold tracking-[0.04em] uppercase whitespace-nowrap [&::before]:content-[''] [&::before]:w-[6px] [&::before]:h-[6px] [&::before]:rounded-[50%] [&::before]:[background:var(--ih-success)] remote__wake"
            data-testid="remote-wake-lock"
            data-state="active"
          >
            Screen on
          </span>
        ) : wakeLock === "denied" || wakeLock === "unavailable" ? (
          <span
            className="inline-flex items-center gap-[var(--ih-space-1)] p-[2px_6px] [border:1px_solid_var(--ih-success)] rounded-[var(--ih-radius-sm)] [background:var(--ih-success-soft)] text-[var(--ih-success)] text-[11px] font-bold tracking-[0.04em] uppercase whitespace-nowrap [&::before]:content-[''] [&::before]:w-[6px] [&::before]:h-[6px] [&::before]:rounded-[50%] [&::before]:[background:var(--ih-success)] remote__wake [border-color:var(--ih-warning)] [background:var(--ih-warning-soft)] text-[var(--ih-warning)] [&::before]:[background:var(--ih-warning)] remote__wake--off"
            data-testid="remote-wake-lock"
            data-state={wakeLock}
          >
            Screen may sleep
          </span>
        ) : null}

        <button
          className={`[.remote_button&]:p-[4px_8px] [.remote_button&]:[border-color:var(--ab-orange)] [.remote_button&]:[background:transparent] [.remote_button&]:text-[var(--ab-orange)] [.remote_button&]:text-[12px] [.remote_button&]:font-bold [.remote_button&]:tracking-[0.04em] [.remote_button&]:uppercase [.remote[data-contrast=high]_button&]:[border-color:var(--ab-orange)] [.remote[data-contrast=high]_button&]:[background:var(--remote-bg)] [.remote[data-contrast=high]_button&]:text-[var(--ab-orange)] remote__midi${midiOn ? " [.remote_button&]:[border-color:var(--ab-orange)] [.remote_button&]:[background:var(--ab-orange)] [.remote_button&]:text-[var(--ih-on-accent)] [.remote[data-contrast=high]_button&]:[border-color:var(--ab-orange)] [.remote[data-contrast=high]_button&]:[background:var(--ab-orange)] [.remote[data-contrast=high]_button&]:text-[var(--ih-on-accent)] remote__midi--on" : ""}`}
          type="button"
          data-testid="remote-midi"
          data-midi-on={midiOn ? "true" : "false"}
          aria-pressed={midiOn}
          aria-label={
            midiOn
              ? "WiFi MIDI is on; open the bridge settings"
              : "Open the MIDI over WiFi bridge"
          }
          onClick={onOpenMidi}
        >
          {midiOn ? "MIDI ON" : "MIDI"}
        </button>

        <button
          className="[.remote_button&]:p-[4px_8px] [.remote_button&]:[border-color:var(--remote-line)] [.remote_button&]:[background:var(--ab-row)] [.remote_button&]:text-[var(--ab-text)] [.remote_button&]:text-[12px] [.remote_button&]:font-bold [.remote_button&]:tracking-[0.04em] [.remote_button&]:uppercase [.remote_button&[aria-pressed=true]]:[border-color:var(--ab-orange)] [.remote_button&[aria-pressed=true]]:[background:var(--ab-orange)] [.remote_button&[aria-pressed=true]]:text-[var(--ih-on-accent)] remote__contrast"
          type="button"
          data-testid="remote-contrast"
          data-contrast={contrast}
          aria-pressed={contrast === "high"}
          aria-label="Toggle the high-contrast stage theme"
          onClick={onToggleContrast}
        >
          {contrastLabel(contrast)}
        </button>

        <span
          className={`inline-flex items-center gap-[var(--ih-space-1)] p-[3px_7px] [border:1px_solid_var(--remote-line)] rounded-[var(--ih-radius-sm)] [background:var(--ab-row)] text-[var(--ab-muted)] text-[11px] font-bold tracking-[0.05em] uppercase [&::before]:content-[''] [&::before]:w-[6px] [&::before]:h-[6px] [&::before]:rounded-[50%] [&::before]:[background:var(--ab-dim)] [.remote[data-contrast=high]_&]:text-[#ffffff] remote__status ${variantClass("remote__status--", connection)} remote__status--${connection}`}
          data-testid="remote-connection"
          data-phase={connection}
        >
          {CONNECTION_LABEL[connection]}
        </span>
      </div>
    </header>
  );
}
