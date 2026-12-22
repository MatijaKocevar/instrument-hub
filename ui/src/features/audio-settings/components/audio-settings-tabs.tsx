import type { ReactElement } from "react";

export type AudioSettingsTab = "device" | "channels" | "midi";

const tabs: ReadonlyArray<{ id: AudioSettingsTab; label: string }> = [
  { id: "device", label: "Device" },
  { id: "channels", label: "Channels" },
  { id: "midi", label: "MIDI" },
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
      className="flex flex-wrap gap-[var(--ih-space-1)] pb-[var(--ih-space-1)] [border-bottom:1px_solid_var(--ih-border)] audio-settings__tabs"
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
          className="min-h-[36px] [border:1px_solid_transparent] rounded-[var(--ih-radius-sm)] p-[0_14px] [background:transparent] text-[var(--ih-muted)] [font:inherit] text-[13px] font-semibold cursor-pointer [touch-action:manipulation] [&:hover]:[background:var(--ih-panel)] [&:hover]:text-[var(--ih-text)] [&[aria-selected=true]]:[border-color:var(--ih-accent)] [&[aria-selected=true]]:[background:var(--ih-accent-soft)] [&[aria-selected=true]]:text-[var(--ih-accent-bright)] audio-settings__tab"
          data-testid={`audio-tab-${entry.id}`}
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
