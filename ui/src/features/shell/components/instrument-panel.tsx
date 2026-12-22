import type { ReactElement } from "react";

import { followsArmedSlot, InstrumentPage, MasterPage } from "../../instrument";
import type { ShellData } from "../hooks/use-shell-data";
import * as actions from "../../../state/actions";

export function InstrumentPanel({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const {
    app,
    state,
    armedSlot,
    master,
    instrumentSlot,
    instrumentPatch,
    track,
  } = shell;

  if (master) {
    return (
      <MasterPage
        chain={app.masterFxChain}
        chainUnavailable={app.masterFxError !== null}
        chainBusy={app.masterFxBusy}
        plugins={app.plugins?.plugins ?? null}
        gain={state?.settings.masterGain ?? 1}
        balance={state?.settings.masterBalance ?? 0}
        loading={state === null}
        onAddInsert={(insert) => {
          void actions.addMasterFxInsert(insert);
        }}
        onRemoveInsert={(index) => {
          void actions.removeMasterFxInsert(index);
        }}
        onToggleBypass={(index, bypassed) => {
          void actions.setMasterFxBypass(index, bypassed);
        }}
        onMoveInsert={(from, to) => {
          void actions.moveMasterFxInsert(from, to);
        }}
        onUpdateInsert={(index, update) => {
          void actions.updateMasterFxInsert(index, update);
        }}
        onRetryChain={() => {
          void actions.loadMasterFxChain({ force: true });
        }}
      />
    );
  }

  return (
    <InstrumentPage
      patch={instrumentPatch}
      armedSlot={armedSlot}
      following={followsArmedSlot(armedSlot)}
      chain={app.fxSlot === instrumentSlot ? app.fxChain : null}
      chainUnavailable={app.fxSlot === instrumentSlot && app.fxError !== null}
      chainBusy={app.fxBusy}
      sourceBusy={app.sourceBusy}
      editorOpen={instrumentPatch?.editorOpen === true}
      editorBusy={app.editorBusy}
      reloadBusy={app.reloadBusy && app.reloadSlot === instrumentSlot}
      captureBusy={app.captureBusy}
      plugins={app.plugins?.plugins ?? null}
      pluginsUnavailable={app.pluginError !== null}
      audioInputs={app.audio?.inputChannels ?? null}
      track={track}
      loading={state === null}
      onSourceChange={(slot, source) => {
        void actions.changeInstrumentSource(slot, source);
      }}
      onOpenEditor={(slot) => {
        void actions.openInstrumentEditor(slot);
      }}
      onReloadPlugin={(slot) => {
        void actions.reloadInstrumentPlugin(slot);
      }}
      onCaptureState={(slot) => {
        void actions.savePatchSound(slot);
      }}
      onAddInsert={(slot, insert) => {
        void actions.addFxInsert(slot, insert);
      }}
      onRemoveInsert={(slot, index) => {
        void actions.removeFxInsert(slot, index);
      }}
      onToggleBypass={(slot, index, bypassed) => {
        void actions.updateFxInsert(slot, index, { bypassed });
      }}
      onMoveInsert={(slot, from, to) => {
        void actions.moveFxInsert(slot, from, to);
      }}
      onUpdateInsert={(slot, index, update) => {
        void actions.updateFxInsert(slot, index, update);
      }}
      onReadTuner={(slot, index) => actions.getTuner(slot, index)}
      onReadMeter={(slot, index) => actions.getFxMeter(slot, index)}
      onRetryChain={(slot) => {
        void actions.loadFxChain(slot, { force: true });
      }}
      onAssignHotFx={(trackIndex, hot, insertId) => {
        void actions.assignTrackHotFx(trackIndex, hot, insertId);
      }}
      onRenameTrack={(trackIndex, name) => {
        void actions.renameTrack(trackIndex, name);
      }}
    />
  );
}
