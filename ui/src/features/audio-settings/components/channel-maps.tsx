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
      className="m-0 min-w-0 border border-[var(--ab-line)] bg-[var(--ab-deep)] p-[6px_8px_8px] [&_legend]:p-[0_4px] [&_legend]:text-[9px] [&_legend]:font-bold [&_legend]:uppercase [&_legend]:tracking-[0.08em] [&_legend]:text-[var(--ab-muted)] audio-settings__channels"
      data-testid={`${side}-channels`}
    >
      <legend>
        {title}
        <span className="ml-[4px] font-normal text-[var(--ab-muted)] [font-family:var(--ih-mono)] text-[9px] tracking-normal audio-settings__channel-summary">
          {channelSummary(channels)}
        </span>
      </legend>

      <div className="mt-[4px] grid gap-[1px] audio-settings__channel-list">
        {channels.length === 0 ? (
          <span className="text-[10px] text-[var(--ab-muted)] audio-settings__muted">
            No channels
          </span>
        ) : (
          channels.map((channel) => (
            <label
              className="flex min-h-[24px] items-center gap-[6px] px-[2px] text-[10px] text-[var(--ab-text)] hover:bg-[var(--ab-hover)] [&_code]:ml-auto [&_code]:text-[var(--ab-dim)] [&_code]:[font-family:var(--ih-mono)] [&_code]:text-[9px] [&_input]:h-[14px] [&_input]:w-[14px] [&_input]:[accent-color:var(--ab-orange)] [&_input]:[touch-action:manipulation] audio-settings__channel"
              key={`${side}-${String(channel.index)}`}
            >
              <input
                type="checkbox"
                data-testid={`${side}-channel`}
                data-index={channel.index}
                data-help={`Enable ${channel.name} in the ${side} channel map.`}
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
      className="flex min-w-0 flex-col border border-[var(--ab-line)] bg-[var(--ab-row)] audio-settings__section"
      data-testid="channel-maps"
    >
      <h3 className="m-0 flex h-[22px] flex-none items-center border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[6px] text-[9px] font-bold uppercase leading-none tracking-[0.08em] text-[var(--ab-muted)]">
        Channels
      </h3>
      <div className="flex flex-col gap-[8px] p-[8px]">
        <p className="m-0 max-w-[78ch] text-[10px] leading-[1.4] text-[var(--ab-muted)] audio-settings__section-note">
          {activeChannels(outputChannels).length} out ·{" "}
          {activeChannels(inputChannels).length} in active. Enable only the
          channels your interface uses; fewer active channels keep the audio
          callback cheap.
        </p>

        <div className="grid grid-cols-[repeat(auto-fit,_minmax(13rem,_1fr))] gap-[8px] audio-settings__maps">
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
      </div>
    </section>
  );
}
