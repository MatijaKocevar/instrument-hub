import type { ReactElement } from "react";

import { GridView, metersUrlFor } from "../grid";
import { masterStagePath, type RouterState } from "../../state/router";
import { InstrumentPanel } from "./InstrumentPanel";
import { LatencyIndicator } from "./LatencyIndicator";
import type { ShellData } from "./useShellData";
import "./stage.css";

export function GridRoute({
  router,
  shell,
}: {
  readonly router: RouterState;
  readonly shell: ShellData;
}): ReactElement {
  const { app, state, grid, store, master } = shell;

  return (
    <div className="stage" data-testid="stage-page">
      {app.audio !== null ? (
        <div className="stage__latency">
          <LatencyIndicator audio={app.audio} midi={app.midi} />
        </div>
      ) : null}

      <div className="stage__mixer">
        <GridView
          model={grid}
          metersUrl={metersUrlFor(store.baseUrl, store.token)}
          loading={state === null}
          masterGain={state?.settings.masterGain ?? 1}
          masterBalance={state?.settings.masterBalance ?? 0}
          masterFx={state?.master.fx ?? []}
          masterSelected={master}
          onSelectTrack={(index) => {
            if (master) router.navigate("/grid");

            void store.selectTrack(index);
          }}
          onToggleTrackFx={(index, hot) => {
            void store.toggleTrackFx(index, hot);
          }}
          onSetTrackVolume={(index, gain) => {
            void store.setTrackVolume(index, gain);
          }}
          onRenameTrack={(index, name) => {
            void store.renameTrack(index, name);
          }}
          onPanChange={(slot, pan) => {
            void store.updatePatch(slot, { pan });
          }}
          onMuteChange={(slot, mute) => {
            void store.updatePatch(slot, { mute });
          }}
          onSoloChange={(slot, solo) => {
            void store.updatePatch(slot, { solo });
          }}
          onSetMasterGain={(gain) => {
            void store.setMasterGain(gain);
          }}
          onSetMasterBalance={(balance) => {
            void store.setMasterBalance(balance);
          }}
          onToggleMasterFx={(index, bypassed) => {
            void store.setMasterFxBypass(index, bypassed);
          }}
          onOpenMaster={() => {
            router.navigate(masterStagePath());
          }}
        />
      </div>

      <div className="stage__instrument">
        <InstrumentPanel shell={shell} />
      </div>
    </div>
  );
}
