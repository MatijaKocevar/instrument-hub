import type { ReactElement } from "react";

import { AudioSettingsPanel, WifiMidiPanel } from "../../audio-settings";
import { MidiPanel } from "../../midi";
import type { ShellData } from "../hooks/use-shell-data";
import * as actions from "../../../state/actions";

export function AudioRoute({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const { app, state } = shell;

  return (
    <section
      className="flex flex-col gap-[var(--ih-space-3)] app__stack"
      data-testid="audio-page"
    >
      <AudioSettingsPanel
        audio={app.audio}
        measurement={app.measurement}
        wizard={app.audioWizard}
        unavailable={app.audioError !== null}
        busy={app.audioBusy}
        wizardBusy={app.audioWizardBusy}
        loading={state === null && app.audio === null}
        masterLimiterThresholdDb={
          state?.settings.masterLimiterThresholdDb ?? -0.3
        }
        onMasterLimiterThresholdChange={(value) =>
          actions.setMasterLimiterThreshold(value)
        }
        onChange={(patch) => {
          void actions.updateAudio(patch);
        }}
        onMeasure={(source) => {
          void actions.measureLatency(source);
        }}
        onRecommend={() => {
          void actions.recommendAudioSetup();
        }}
        onApplySetup={() => {
          void actions.applyAudioSetup();
        }}
        onDismissSetup={() => {
          actions.dismissAudioWizard();
        }}
        onRetry={() => {
          void actions.refresh();
        }}
        wifiPanel={
          <WifiMidiPanel
            midi={app.midi}
            audio={app.audio}
            busy={app.midiBusy}
            onMeasure={(id) => {
              void actions.measureMidiLatency(id);
            }}
          />
        }
        midiPanel={
          <MidiPanel
            midi={app.midi}
            unavailable={app.midiError !== null}
            busy={app.midiBusy}
            loading={app.midi === null}
            onChangeInput={(patch) => {
              void actions.updateMidiInput(patch);
            }}
            onRefreshMidi={() => {
              void actions.refreshMidi();
            }}
          />
        }
      />
    </section>
  );
}
