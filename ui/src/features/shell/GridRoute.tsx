import type { ReactElement } from "react";

import { GridView, metersUrlFor } from "../grid";
import { InstrumentPanel } from "./InstrumentPanel";
import type { ShellData } from "./useShellData";
import "./stage.css";

export function GridRoute({
  shell,
}: {
  readonly shell: ShellData;
}): ReactElement {
  const { state, grid, store } = shell;

  return (
    <div className="stage" data-testid="stage-page">
      <div className="stage__mixer">
        <GridView
          model={grid}
          metersUrl={metersUrlFor(store.baseUrl, store.token)}
          loading={state === null}
          onSelectTrack={(index) => {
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
        />
      </div>

      <div className="stage__instrument">
        <InstrumentPanel shell={shell} />
      </div>
    </div>
  );
}
