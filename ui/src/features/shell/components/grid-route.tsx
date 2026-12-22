import type { ReactElement } from "react";

import { GridView, metersUrlFor } from "../../grid";
import { masterStagePath, type RouterState } from "../../../state/router";
import { InstrumentPanel } from "./instrument-panel";
import { LatencyIndicator } from "./latency-indicator";
import type { ShellData } from "../hooks/use-shell-data";

export function GridRoute({
  router,
  shell,
}: {
  readonly router: RouterState;
  readonly shell: ShellData;
}): ReactElement {
  const { app, state, grid, store, master } = shell;

  return (
    <div
      className="flex flex-auto flex-col gap-[var(--ih-space-2)] min-w-[0] min-h-[0] max-[900px]:flex-none stage"
      data-testid="stage-page"
    >
      {app.audio !== null ? (
        <div className="flex items-center justify-end min-h-[14px] stage__latency">
          <LatencyIndicator audio={app.audio} midi={app.midi} />
        </div>
      ) : null}

      <div className="flex flex-[0_0_46%] min-w-[0] min-h-[15rem] max-[900px]:flex-none max-[900px]:h-[24rem] stage__mixer">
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

      <div className="flex flex-auto flex-col min-w-[0] min-h-[0] overflow-hidden max-[900px]:overflow-visible stage__instrument">
        <InstrumentPanel shell={shell} />
      </div>
    </div>
  );
}
