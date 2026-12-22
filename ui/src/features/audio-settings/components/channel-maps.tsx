import type { ReactElement } from "react";

import type {
  ControlAudioChannel,
  ControlAudioPatch,
} from "../../../api/client";
import { activeChannels, channelSummary, toggleChannel } from "../utils/model";

function ChannelMap({
  title,
  side,
  channels,
  onChange,
}: {
  title: string;
  side: "input" | "output";
  channels: ControlAudioChannel[];
  onChange?: ((patch: ControlAudioPatch) => void) | undefined;
}): ReactElement {
  return (
    <fieldset
      className="m-[0] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[6px_8px_8px] [background:var(--ih-panel)] [&_legend]:p-[0_4px] [&_legend]:text-[var(--ih-text)] [&_legend]:text-[12px] [&_legend]:font-semibold audio-settings__channels"
      data-testid={`${side}-channels`}
    >
      <legend>
        {title}
        <span className="ml-[var(--ih-space-1)] text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[11px] font-normal audio-settings__channel-summary">
          {channelSummary(channels)}
        </span>
      </legend>

      <div className="grid gap-[1px] mt-[var(--ih-space-1)] audio-settings__channel-list">
        {channels.length === 0 ? (
          <span className="text-[var(--ih-muted)] text-[11px] audio-settings__muted">
            No channels
          </span>
        ) : (
          channels.map((channel) => (
            <label
              className="flex items-center gap-[var(--ih-space-2)] min-h-[36px] p-[0_2px] rounded-[var(--ih-radius-sm)] text-[var(--ih-text)] text-[12px] [&_input]:w-[18px] [&_input]:h-[18px] [&_input]:[accent-color:var(--ih-accent)] [&_code]:ml-[auto] [&_code]:text-[var(--ih-muted)] [&_code]:[font-family:var(--ih-mono)] [&_code]:text-[11px] audio-settings__channel"
              key={`${side}-${String(channel.index)}`}
            >
              <input
                type="checkbox"
                data-testid={`${side}-channel`}
                data-index={channel.index}
                checked={channel.active}
                onChange={() => {
                  if (onChange === undefined) return;

                  onChange(
                    side === "input"
                      ? {
                          inputChannels: toggleChannel(channels, channel.index),
                        }
                      : {
                          outputChannels: toggleChannel(
                            channels,
                            channel.index,
                          ),
                        },
                  );
                }}
              />
              <span>{channel.name}</span>
              <code>{channel.index}</code>
            </label>
          ))
        )}
      </div>
    </fieldset>
  );
}

interface ChannelMapsProps {
  readonly inputChannels: ControlAudioChannel[];
  readonly outputChannels: ControlAudioChannel[];
  readonly onChange?: ((patch: ControlAudioPatch) => void) | undefined;
}

export function ChannelMaps({
  inputChannels,
  outputChannels,
  onChange,
}: ChannelMapsProps): ReactElement {
  return (
    <section
      className="[border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[0_var(--ih-space-2)] [background:var(--ih-panel)] [&[open]]:pb-[var(--ih-space-2)] audio-settings__section"
      data-testid="channel-maps"
    >
      <p className="m-[0_0_var(--ih-space-2)] text-[var(--ih-muted)] text-[12px] leading-[1.5] audio-settings__section-note">
        {activeChannels(outputChannels).length} out ·{" "}
        {activeChannels(inputChannels).length} in active. Enable only the
        channels your interface uses; fewer active channels keep the audio
        callback cheap.
      </p>

      <div className="grid grid-cols-[repeat(auto-fit,_minmax(13rem,_1fr))] gap-[var(--ih-space-2)] audio-settings__maps">
        <ChannelMap
          title="Input map"
          side="input"
          channels={inputChannels}
          onChange={onChange}
        />
        <ChannelMap
          title="Output map"
          side="output"
          channels={outputChannels}
          onChange={onChange}
        />
      </div>
    </section>
  );
}
