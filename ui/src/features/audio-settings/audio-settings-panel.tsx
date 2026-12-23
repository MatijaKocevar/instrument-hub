import { useState, type ReactElement, type ReactNode } from "react";

import type {
  ControlAudioMeasurement,
  ControlAudioPatch,
  ControlAudioState,
  ControlAudioWizard,
} from "../../api/client";
import type { MeasurementSource } from "../../api/audio";
import { AudioSettingsFooter } from "./components/audio-settings-footer";
import { AudioSettingsHeader } from "./components/audio-settings-header";
import { AudioSettingsSkeleton } from "./components/audio-settings-skeleton";
import { AudioSettingsUnavailable } from "./components/audio-settings-unavailable";
import {
  AudioSettingsTabs,
  type AudioSettingsTab,
} from "./components/audio-settings-tabs";
import { AudioSetupControl } from "./components/audio-setup-control";
import { ChannelMaps } from "./components/channel-maps";
import { DeviceControls } from "./components/device-controls";
import { DevicePicker } from "./components/device-picker";
import { LatencyReadout } from "./components/latency-readout";
import { MeasureControl } from "./components/measure-control";
import { RestoreNotice } from "./components/restore-notice";
import { XrunCounter } from "./components/xrun-counter";

export interface AudioSettingsPanelProps {
  readonly audio: ControlAudioState | null;
  readonly measurement?: ControlAudioMeasurement | null;
  readonly wizard?: ControlAudioWizard | null;
  readonly unavailable?: boolean;
  readonly busy?: boolean;
  readonly wizardBusy?: boolean;
  readonly loading?: boolean;
  readonly onChange?: (patch: ControlAudioPatch) => void;
  readonly onMeasure?: (source: MeasurementSource) => void;
  readonly onRecommend?: () => void;
  readonly onApplySetup?: () => void;
  readonly onDismissSetup?: () => void;
  readonly onRetry?: () => void;
  readonly midiPanel?: ReactNode;
  readonly wifiPanel?: ReactNode;
}

const SECTION_HEADER =
  "m-0 flex h-[22px] flex-none items-center border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[6px] text-[9px] font-bold uppercase leading-none tracking-[0.08em] text-[var(--ab-muted)]";

export function AudioSettingsPanel({
  audio,
  measurement = null,
  wizard = null,
  unavailable = false,
  busy = false,
  wizardBusy = false,
  loading = false,
  onChange,
  onMeasure,
  onRecommend,
  onApplySetup,
  onDismissSetup,
  onRetry,
  midiPanel = null,
  wifiPanel = null,
}: AudioSettingsPanelProps): ReactElement {
  const [tab, setTab] = useState<AudioSettingsTab>("device");

  if (loading || audio === null) {
    return unavailable ? (
      <AudioSettingsUnavailable onRetry={onRetry} />
    ) : (
      <AudioSettingsSkeleton />
    );
  }

  return (
    <section
      className="flex min-w-0 flex-col gap-[8px] bg-[var(--ab-row)] p-0 text-[var(--ab-text)] audio-settings"
      aria-label="Audio settings"
      aria-busy={busy}
      data-testid="audio-settings"
      data-open={audio.open}
      data-buffer-size={audio.bufferSize}
    >
      <AudioSettingsHeader audio={audio} />

      <AudioSettingsTabs tab={tab} onChange={setTab} />

      {tab === "device" ? (
        <>
          <p className="m-0 max-w-[78ch] text-[10px] leading-[1.4] text-[var(--ab-muted)] audio-settings__lede">
            Pick the interface you play through, then set the sample rate and
            buffer. Smaller buffers mean lower latency; raise the buffer again
            if audio starts crackling.
          </p>

          <RestoreNotice audio={audio} busy={busy} onChange={onChange} />

          <div className="grid grid-cols-[minmax(0,_1.35fr)_minmax(0,_1fr)] items-start gap-[8px] max-[1100px]:grid-cols-[minmax(0,_1fr)] audio-settings__layout">
            <section className="flex min-h-0 min-w-0 flex-col border border-[var(--ab-line)] bg-[var(--ab-row)] audio-settings__panel audio-settings__panel--devices">
              <h3 className={SECTION_HEADER}>Interface</h3>
              <div className="flex min-h-0 flex-col p-[8px] audio-settings__panel-body">
                <DevicePicker audio={audio} busy={busy} onChange={onChange} />
              </div>
            </section>

            <div className="flex min-w-0 flex-col gap-[8px] audio-settings__column">
              <section className="flex min-w-0 flex-col border border-[var(--ab-line)] bg-[var(--ab-row)] audio-settings__panel">
                <h3 className={SECTION_HEADER}>Format</h3>
                <div className="flex flex-col p-[8px] audio-settings__panel-body">
                  <DeviceControls
                    audio={audio}
                    busy={busy}
                    onChange={onChange}
                  />
                </div>
              </section>

              <section className="flex min-w-0 flex-col border border-[var(--ab-line)] bg-[var(--ab-row)] audio-settings__panel">
                <h3 className={SECTION_HEADER}>Latency</h3>
                <div className="flex flex-col p-[8px] audio-settings__panel-body">
                  <LatencyReadout latency={audio.latency} />
                </div>
              </section>

              {wifiPanel}

              <section className="flex min-w-0 flex-col border border-[var(--ab-line)] bg-[var(--ab-row)] audio-settings__panel">
                <h3 className={SECTION_HEADER}>Diagnostics</h3>
                <div className="flex flex-col gap-[6px] p-[8px] audio-settings__panel-body">
                  <div className="grid grid-cols-[minmax(6rem,_auto)_minmax(0,_1fr)] items-stretch gap-[6px] max-[720px]:grid-cols-[minmax(0,_1fr)] audio-settings__readout-row">
                    <XrunCounter
                      xruns={audio.xruns}
                      deviceXruns={audio.deviceXruns}
                      callbackOverruns={audio.callbackOverruns}
                    />
                    <MeasureControl
                      measurement={measurement}
                      busy={busy}
                      onMeasure={onMeasure}
                    />
                  </div>
                </div>
              </section>

              <AudioSetupControl
                wizard={wizard}
                busy={wizardBusy}
                onRecommend={onRecommend}
                onApply={onApplySetup}
                onDismiss={onDismissSetup}
              />
            </div>
          </div>
        </>
      ) : null}

      {tab === "channels" ? (
        <ChannelMaps
          inputChannels={audio.inputChannels}
          outputChannels={audio.outputChannels}
          onChange={onChange}
        />
      ) : null}

      {tab === "midi" ? midiPanel : null}

      <AudioSettingsFooter audio={audio} />
    </section>
  );
}
