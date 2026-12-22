import type { ReactElement } from "react";

import type { ControlAudioPatch, ControlAudioState } from "../../../api/client";
import {
  forgetDevicePatch,
  restoreFallback,
  storedDeviceLabel,
  storedDevicePatch,
} from "../utils/model";

interface RestoreNoticeProps {
  readonly audio: ControlAudioState;
  readonly busy: boolean;
  readonly onChange?: ((patch: ControlAudioPatch) => void) | undefined;
}

export function RestoreNotice({
  audio,
  busy,
  onChange,
}: RestoreNoticeProps): ReactElement | null {
  const notice = restoreFallback(audio);

  if (notice === null) return null;

  const stored = storedDevicePatch(audio);
  const disabled = busy || onChange === undefined;

  return (
    <aside
      className="flex flex-wrap items-center justify-between gap-[var(--ih-space-2)_var(--ih-space-3)] [border:1px_solid_var(--ih-warning)] [border-left-width:3px] rounded-[var(--ih-radius-sm)] p-[8px_10px] [background:var(--ih-warning-soft)] audio-settings__restore"
      data-testid="audio-restore"
      data-fallback={String(audio.restore.fallback)}
    >
      <div className="grid gap-[1px] min-w-[14rem] flex-[1_1_20rem] audio-settings__restore-copy">
        <p className="m-[0] text-[var(--ih-warning)] text-[10px] font-bold tracking-[0.1em] uppercase audio-settings__restore-eyebrow">
          Using fallback
        </p>
        <p
          className="m-[0] text-[var(--ih-text-bright)] text-[13px] font-semibold audio-settings__restore-device"
          data-testid="audio-restore-device"
        >
          {notice.device}
        </p>
        <p
          className="m-[0] text-[var(--ih-text)] text-[12px] audio-settings__restore-reason"
          data-testid="audio-restore-reason"
        >
          {notice.reason}
        </p>
        {stored === null ? null : (
          <p
            className="m-[0] text-[var(--ih-muted)] text-[11px] audio-settings__restore-stored"
            data-testid="audio-restore-stored"
          >
            Stored: {storedDeviceLabel(stored)}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-[var(--ih-space-1)] [&_button]:min-h-[40px] [&_button]:[border:1px_solid_var(--ih-border-strong)] [&_button]:rounded-[var(--ih-radius)] [&_button]:p-[0_10px] [&_button]:[background:var(--ih-panel-raised)] [&_button]:text-[var(--ih-text)] [&_button]:[font:inherit] [&_button]:text-[12px] [&_button]:font-medium [&_button]:cursor-pointer [&_button]:[touch-action:manipulation] [&_button:first-child]:[border-color:var(--ih-accent)] [&_button:first-child]:[background:var(--ih-accent-soft)] [&_button:first-child]:text-[var(--ih-accent-bright)] [&_button:disabled]:[cursor:progress] [&_button:disabled]:opacity-[0.55] audio-settings__restore-actions">
        <button
          type="button"
          data-testid="audio-use-stored-device"
          disabled={disabled || stored === null}
          onClick={() => {
            if (stored !== null) onChange?.(stored);
          }}
        >
          Use this device
        </button>
        <button
          type="button"
          data-testid="audio-forget-device"
          disabled={disabled}
          onClick={() => {
            onChange?.(forgetDevicePatch(audio));
          }}
        >
          Forget device
        </button>
      </div>
    </aside>
  );
}
