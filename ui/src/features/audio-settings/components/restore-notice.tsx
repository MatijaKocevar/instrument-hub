import type { ReactElement } from "react";

import type { ControlAudioPatch, ControlAudioState } from "../../../api/client";
import { AbButton } from "../../../ui";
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
      className="flex flex-wrap items-center justify-between gap-[6px_10px] border border-[var(--ab-line)] border-l-[3px] border-l-[var(--ab-yellow)] bg-[var(--ih-warning-soft)] px-[8px] py-[5px] audio-settings__restore"
      data-testid="audio-restore"
      data-fallback={String(audio.restore.fallback)}
    >
      <div className="grid min-w-[12rem] flex-[1_1_18rem] gap-[1px] audio-settings__restore-copy">
        <p className="m-0 text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--ab-yellow)] audio-settings__restore-eyebrow">
          Using fallback
        </p>
        <p
          className="m-0 text-[11px] font-bold text-[var(--ab-text-bright)] audio-settings__restore-device"
          data-testid="audio-restore-device"
        >
          {notice.device}
        </p>
        <p
          className="m-0 text-[10px] leading-[1.3] text-[var(--ab-text)] audio-settings__restore-reason"
          data-testid="audio-restore-reason"
        >
          {notice.reason}
        </p>
        {stored === null ? null : (
          <p
            className="m-0 text-[9px] text-[var(--ab-muted)] audio-settings__restore-stored"
            data-testid="audio-restore-stored"
          >
            Stored: {storedDeviceLabel(stored)}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-[4px] audio-settings__restore-actions">
        <AbButton
          variant="active"
          className="font-bold"
          help="Switch back to the stored audio device."
          data-testid="audio-use-stored-device"
          disabled={disabled || stored === null}
          onClick={() => {
            if (stored !== null) onChange?.(stored);
          }}
        >
          Use this device
        </AbButton>
        <AbButton
          variant="danger"
          help="Forget the stored device and keep using the current fallback."
          data-testid="audio-forget-device"
          disabled={disabled}
          onClick={() => {
            onChange?.(forgetDevicePatch(audio));
          }}
        >
          Forget device
        </AbButton>
      </div>
    </aside>
  );
}
