import type { ReactElement } from "react";

import type { ControlAudioState } from "../../../api/client";
import { activeChannels } from "../utils/model";

interface AudioSettingsFooterProps {
  readonly audio: ControlAudioState;
}

export function AudioSettingsFooter({
  audio,
}: AudioSettingsFooterProps): ReactElement {
  return (
    <footer className="flex flex-wrap justify-between gap-[var(--ih-space-1)] [border-top:1px_solid_var(--ih-border)] pt-[var(--ih-space-2)] text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[12px] [font-variant-numeric:tabular-nums] audio-settings__footer">
      <span>
        {audio.open
          ? `${String(activeChannels(audio.outputChannels).length)} out · ` +
            `${String(activeChannels(audio.inputChannels).length)} in`
          : "Select a device to start audio"}
      </span>
      <span>{audio.callbacks.toLocaleString("en-US")} callbacks</span>
    </footer>
  );
}
