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
import { MasterLimiterControl } from "./components/master-limiter-control";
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
  readonly masterLimiterThresholdDb?: number;
  readonly onMasterLimiterThresholdChange?: (value: number) => Promise<boolean>;
  readonly onChange?: (patch: ControlAudioPatch) => void;
  readonly onMeasure?: (source: MeasurementSource) => void;
  readonly onRecommend?: () => void;
  readonly onApplySetup?: () => void;
  readonly onDismissSetup?: () => void;
  readonly onRetry?: () => void;
  readonly midiPanel?: ReactNode;
  readonly wifiPanel?: ReactNode;
}

export function AudioSettingsPanel({
  audio,
  measurement = null,
  wizard = null,
  unavailable = false,
  busy = false,
  wizardBusy = false,
  loading = false,
  masterLimiterThresholdDb = -0.3,
  onMasterLimiterThresholdChange,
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
      className="flex flex-col gap-[var(--ih-space-3)] p-[0] [border:0] rounded-[0] [background:transparent] text-[var(--ih-text)] audio-settings"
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
          <p className="m-[0] max-w-[72ch] text-[var(--ih-muted)] text-[13px] leading-[1.5] audio-settings__lede">
            Pick the interface you play through, then set the sample rate and
            buffer. Smaller buffers mean lower latency; raise the buffer again
            if audio starts crackling.
          </p>

          <RestoreNotice audio={audio} busy={busy} onChange={onChange} />

          <div className="grid grid-cols-[minmax(0,_1.35fr)_minmax(0,_1fr)] gap-[var(--ih-space-3)] items-start max-[1100px]:grid-cols-[minmax(0,_1fr)] audio-settings__layout">
            <section className="flex flex-col gap-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] p-[var(--ih-space-2)_var(--ih-space-3)] [background:var(--ih-panel)] audio-settings__panel min-h-[0] audio-settings__panel--devices">
              <h3 className="m-[0] text-[var(--ih-muted)] text-[11px] font-bold tracking-[0.12em] uppercase audio-settings__panel-title">
                Interface
              </h3>
              <DevicePicker audio={audio} busy={busy} onChange={onChange} />
            </section>

            <div className="flex min-w-[0] flex-col gap-[var(--ih-space-3)] audio-settings__column">
              <section className="flex flex-col gap-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] p-[var(--ih-space-2)_var(--ih-space-3)] [background:var(--ih-panel)] audio-settings__panel">
                <h3 className="m-[0] text-[var(--ih-muted)] text-[11px] font-bold tracking-[0.12em] uppercase audio-settings__panel-title">
                  Format
                </h3>
                <DeviceControls audio={audio} busy={busy} onChange={onChange} />
              </section>

              <section className="flex flex-col gap-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] p-[var(--ih-space-2)_var(--ih-space-3)] [background:var(--ih-panel)] audio-settings__panel">
                <h3 className="m-[0] text-[var(--ih-muted)] text-[11px] font-bold tracking-[0.12em] uppercase audio-settings__panel-title">
                  Latency
                </h3>
                <LatencyReadout latency={audio.latency} />
              </section>

              <section className="flex flex-col gap-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] p-[var(--ih-space-2)_var(--ih-space-3)] [background:var(--ih-panel)] audio-settings__panel">
                <h3 className="m-[0] text-[var(--ih-muted)] text-[11px] font-bold tracking-[0.12em] uppercase audio-settings__panel-title">
                  Master limiter
                </h3>
                <MasterLimiterControl
                  thresholdDb={masterLimiterThresholdDb}
                  {...(onMasterLimiterThresholdChange !== undefined
                    ? { onCommit: onMasterLimiterThresholdChange }
                    : {})}
                />
              </section>

              {wifiPanel}

              <section className="flex flex-col gap-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] p-[var(--ih-space-2)_var(--ih-space-3)] [background:var(--ih-panel)] audio-settings__panel">
                <h3 className="m-[0] text-[var(--ih-muted)] text-[11px] font-bold tracking-[0.12em] uppercase audio-settings__panel-title">
                  Diagnostics
                </h3>
                <div className="grid grid-cols-[minmax(6rem,_auto)_minmax(0,_1fr)] gap-[var(--ih-space-2)] items-stretch audio-settings__readout-row">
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
