import type { ReactElement } from "react";

import type { EffectDragPayload } from "./utils/effect-drag";
import type { GridModel } from "./utils/model";
import { MasterTrack } from "./components/master-track";
import {
  MasterTrackSkeleton,
  TrackGridSkeleton,
} from "./components/track-grid-skeleton";
import { TrackGridTable } from "./components/track-grid-table";
import { TrackMeterProvider } from "./components/track-meter-provider";

export interface GridViewProps {
  readonly model: GridModel;
  readonly metersUrl?: string;
  readonly loading?: boolean;
  readonly masterGain?: number;
  readonly masterBalance?: number;
  readonly masterSelected?: boolean;
  readonly onSelectTrack?: (index: number) => void;
  readonly onSetTrackVolume?: (index: number, gain: number) => void;
  readonly onRenameTrack?: (index: number, name: string) => void;
  readonly onPanChange?: (slot: number, pan: number) => void;
  readonly onMuteChange?: (slot: number, muted: boolean) => void;
  readonly onSoloChange?: (slot: number, solo: boolean) => void;
  readonly onSetMasterGain?: (gain: number) => void;
  readonly onSetMasterBalance?: (balance: number) => void;
  readonly onOpenMaster?: () => void;
  readonly onDropEffect?: (trackIndex: number, payload: EffectDragPayload) => void;
}

export function GridView({
  model,
  metersUrl = "",
  loading = false,
  masterGain = 1,
  masterBalance = 0,
  masterSelected = false,
  onSelectTrack,
  onSetTrackVolume,
  onRenameTrack,
  onPanChange,
  onMuteChange,
  onSoloChange,
  onSetMasterGain,
  onSetMasterBalance,
  onOpenMaster,
  onDropEffect,
}: GridViewProps): ReactElement {
  return (
    <section
      className="flex flex-col gap-[var(--ih-space-2)] p-[0] [border:0] rounded-[0] [background:transparent] [&[data-layout=tracks]]:p-[0] [&[data-layout=tracks]]:[border:0] [&[data-layout=tracks]]:rounded-[0] [&[data-layout=tracks]]:[background:transparent] [&[data-layout=tracks]]:gap-[0] [.app[data-route=grid]_&]:min-h-[0] [.app[data-route=grid]_&]:flex-auto [.stage\_\_mixer_&]:flex-auto [.stage\_\_mixer_&]:min-w-[0] [.stage\_\_mixer_&]:min-h-[0]"
      aria-label="Instrument grid"
      aria-busy={loading}
      data-testid="instrument-grid"
      data-layout={model.layout}
      data-armed-slot={model.armedSlot}
      data-loading={loading ? "true" : "false"}
    >
      {loading ? (
        <div className="flex flex-auto gap-[var(--ih-space-1)] min-w-[0] min-h-[0] grid__stage">
          <TrackGridSkeleton />
          <MasterTrackSkeleton />
        </div>
      ) : (
        <TrackMeterProvider url={metersUrl}>
          <div className="flex flex-auto gap-[var(--ih-space-1)] min-w-[0] min-h-[0] grid__stage">
            {model.tracks.length === 0 ? (
              <div className="overflow-x-auto pb-[1px] [overscroll-behavior-x:contain] [scrollbar-width:thin] [-webkit-overflow-scrolling:touch] [.grid\_\_stage_>&]:flex-auto [.grid\_\_stage_>&]:min-w-[0] [.grid\_\_stage_>&]:h-[100%] [.app[data-route=grid]_&]:min-h-[0] [.app[data-route=grid]_&]:flex-auto [.app[data-route=grid]_&]:overflow-auto max-[900px]:[.app[data-route=grid]_&]:[scroll-snap-type:x_proximity] [.stage\_\_mixer_&]:flex-auto [.stage\_\_mixer_&]:min-w-[0] [.stage\_\_mixer_&]:overflow-auto grid__scroll">
                <div
                  className="p-[var(--ih-space-4)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[13px] text-center grid__empty"
                  data-testid="grid-empty"
                >
                  No performance tracks in this set yet.
                </div>
              </div>
            ) : (
              <TrackGridTable
                model={model}
                {...(onSelectTrack !== undefined ? { onSelectTrack } : {})}
                {...(onSetTrackVolume !== undefined
                  ? { onSetTrackVolume }
                  : {})}
                {...(onRenameTrack !== undefined ? { onRenameTrack } : {})}
                {...(onPanChange !== undefined ? { onPanChange } : {})}
                {...(onMuteChange !== undefined ? { onMuteChange } : {})}
                {...(onSoloChange !== undefined ? { onSoloChange } : {})}
                {...(onDropEffect !== undefined ? { onDropEffect } : {})}
              />
            )}

            <MasterTrack
              gain={masterGain}
              balance={masterBalance}
              selected={masterSelected}
              onSetGain={onSetMasterGain}
              onSetBalance={onSetMasterBalance}
              onOpen={onOpenMaster}
              {...(onDropEffect !== undefined ? { onDropEffect } : {})}
            />
          </div>
        </TrackMeterProvider>
      )}
    </section>
  );
}
