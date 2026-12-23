import type { ReactElement } from "react";

import {
  GridView,
  insertRequestForEffect,
  type EffectDragPayload,
} from "../../grid";
import { masterStagePath, type RouterState } from "../../../state/utils/router";
import { DetailDock } from "../../../ui";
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
  const contextLabel = master
    ? "Master · Main out"
    : shell.track === null
      ? "No track selected"
      : `Track ${String(shell.track.index + 1).padStart(2, "0")} · ${shell.track.name}`;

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
      className="flex flex-auto flex-col min-w-[0] min-h-[0] overflow-hidden [background:var(--ab-canvas)] max-[900px]:flex-none max-[900px]:overflow-visible stage"
      data-testid="stage-page"
    >
      <div className="flex flex-auto min-w-[0] min-h-[140px] p-0 max-[900px]:flex-none max-[900px]:h-[24rem] stage__mixer">
        <GridView
          model={grid}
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

      <DetailDock
        route="grid"
        testId="stage-detail-dock"
        className="stage__instrument max-[900px]:h-[24rem]"
      >
        <div className="flex h-[22px] flex-none items-center justify-between gap-[6px] border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[6px]">
          <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--ab-text)]">
            Device Chain
          </span>
          <span className="min-w-0 truncate text-[10px] text-[var(--ab-muted)]">
            {contextLabel}
          </span>
        </div>
        <div className="flex min-h-0 min-w-0 flex-auto flex-col overflow-hidden">
          <InstrumentPanel shell={shell} />
        </div>
      </DetailDock>
    </div>
  );
}
