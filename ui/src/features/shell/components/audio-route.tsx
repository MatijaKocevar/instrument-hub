import type { ReactElement } from "react";

import { AudioSettingsPanel, WifiMidiPanel } from "../../audio-settings";
import { MidiPanel } from "../../midi";
import type { ShellData } from "../hooks/use-shell-data";

export function AudioRoute({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const { app, state, store } = shell;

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
        onChange={(patch) => {
          void store.updateAudio(patch);
        }}
        onMeasure={(source) => {
          void store.measureLatency(source);
        }}
        onRecommend={() => {
          void store.recommendAudioSetup();
        }}
        onApplySetup={() => {
          void store.applyAudioSetup();
        }}
        onDismissSetup={() => {
          store.dismissAudioWizard();
        }}
        onRetry={() => {
          void store.refresh();
        }}
        wifiPanel={
          <WifiMidiPanel
            midi={app.midi}
            audio={app.audio}
            busy={app.midiBusy}
            onMeasure={(id) => {
              void store.measureMidiLatency(id);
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
              void store.updateMidiInput(patch);
            }}
            onRefreshMidi={() => {
              void store.refreshMidi();
            }}
          />
        }
      />
    </section>
  );
}
