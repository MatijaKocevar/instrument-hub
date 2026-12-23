import type { ReactElement } from "react";

export type AudioSettingsTab = "device" | "channels" | "midi";

const tabs: ReadonlyArray<{
  id: AudioSettingsTab;
  label: string;
  help: string;
}> = [
  {
    id: "device",
    label: "Device",
    help: "Show the audio interface, format, latency and diagnostics.",
  },
  {
    id: "channels",
    label: "Channels",
    help: "Choose which input and output channels the audio engine uses.",
  },
  {
    id: "midi",
    label: "MIDI",
    help: "Show MIDI inputs, controller roles and pad grid setup.",
  },
];

interface AudioSettingsTabsProps {
  readonly tab: AudioSettingsTab;
  readonly onChange: (tab: AudioSettingsTab) => void;
}

export function AudioSettingsTabs({
  tab,
  onChange,
}: AudioSettingsTabsProps): ReactElement {
  return (
    <div
      className="flex flex-wrap items-end gap-0 border-b border-[var(--ab-line)] bg-[var(--ab-stage)] audio-settings__tabs"
      role="tablist"
      aria-label="Audio settings sections"
      data-testid="audio-settings-tabs"
    >
      {tabs.map((entry) => (
        <button
          key={entry.id}
          type="button"
          role="tab"
          id={`audio-tab-${entry.id}`}
          aria-selected={tab === entry.id}
          aria-controls={`audio-panel-${entry.id}`}
          className="inline-flex h-[24px] items-center border-0 border-b-2 border-b-transparent bg-transparent px-[12px] text-[11px] font-bold leading-none text-[var(--ab-muted)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] [touch-action:manipulation] [&[aria-selected=true]]:border-b-[var(--ab-orange)] [&[aria-selected=true]]:bg-[var(--ab-row)] [&[aria-selected=true]]:text-[var(--ab-text-bright)] [&[aria-selected=true]]:hover:bg-[var(--ab-row)] [&[aria-selected=true]]:hover:text-[var(--ab-text-bright)] audio-settings__tab"
          data-testid={`audio-tab-${entry.id}`}
          data-help={entry.help}
          onClick={() => {
            onChange(entry.id);
          }}
        >
          {entry.label}
        </button>
      ))}
    </div>
  );
}
