import type { ReactElement } from "react";

import {
  GridView,
  insertRequestForEffect,
  metersUrlFor,
  type EffectDragPayload,
} from "../../grid";
import { masterStagePath, type RouterState } from "../../../state/utils/router";
import { InstrumentPanel } from "./instrument-panel";
import type { ShellData } from "../hooks/use-shell-data";
import * as actions from "../../../state/actions";

export function GridRoute({
  router,
  shell,
}: {
  readonly router: RouterState;
  readonly shell: ShellData;
}): ReactElement {
  const { app, state, grid, master } = shell;
  const plugins = app.plugins?.plugins ?? [];

  const dropEffect = (trackIndex: number, payload: EffectDragPayload): void => {
    if (trackIndex < 0) {
      const existing = (app.masterFxChain?.inserts ?? []).map(
        (insert) => insert.id,
      );
      const insert = insertRequestForEffect(payload, existing, plugins);

      if (insert !== null) void actions.addMasterFxInsert(insert);

      return;
    }

    const track = grid.tracks.find(
      (candidate) => candidate.index === trackIndex,
    );

    if (track === undefined) return;

    void actions.addEffectToSlot(track.slot, (existing) =>
      insertRequestForEffect(payload, existing, plugins),
    );
  };

  return (
    <div
      className="flex flex-auto flex-col gap-[var(--ih-space-2)] min-w-[0] min-h-[0] max-[900px]:flex-none stage"
      data-testid="stage-page"
    >
      <div className="flex flex-auto min-w-[0] min-h-[140px] max-[900px]:flex-none max-[900px]:h-[24rem] stage__mixer">
        <GridView
          model={grid}
          metersUrl={metersUrlFor(actions.baseUrl(), actions.token())}
          loading={state === null}
          masterGain={state?.settings.masterGain ?? 1}
          masterBalance={state?.settings.masterBalance ?? 0}
          masterSelected={master}
          onSelectTrack={(index) => {
            if (master) router.navigate("/grid");

            void actions.selectTrack(index);
          }}
          onSetTrackVolume={(index, gain) => {
            void actions.setTrackVolume(index, gain);
          }}
          onRenameTrack={(index, name) => {
            void actions.renameTrack(index, name);
          }}
          onPanChange={(slot, pan) => {
            void actions.updatePatch(slot, { pan });
          }}
          onMuteChange={(slot, mute) => {
            void actions.updatePatch(slot, { mute });
          }}
          onSoloChange={(slot, solo) => {
            void actions.updatePatch(slot, { solo });
          }}
          onSetMasterGain={(gain) => {
            void actions.setMasterGain(gain);
          }}
          onSetMasterBalance={(balance) => {
            void actions.setMasterBalance(balance);
          }}
          onOpenMaster={() => {
            router.navigate(masterStagePath());
          }}
          onDropEffect={dropEffect}
        />
      </div>

      <div className="flex flex-[0_0_360px] h-[360px] min-h-[360px] max-h-[360px] flex-col min-w-[0] overflow-hidden max-[900px]:flex-none max-[900px]:overflow-visible stage__instrument">
        <InstrumentPanel shell={shell} />
      </div>
    </div>
  );
}
