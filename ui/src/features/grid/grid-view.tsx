import type { ReactElement } from "react";

import type { GridModel } from "./utils/model";
import { MasterTrack } from "./components/master-track";
import type { MasterFxEntry } from "./components/master-fx-toggle";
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
  readonly masterFx?: readonly MasterFxEntry[];
  readonly masterSelected?: boolean;
  readonly onSelectTrack?: (index: number) => void;
  readonly onToggleTrackFx?: (index: number, hot: number) => void;
  readonly onSetTrackVolume?: (index: number, gain: number) => void;
  readonly onRenameTrack?: (index: number, name: string) => void;
  readonly onPanChange?: (slot: number, pan: number) => void;
  readonly onMuteChange?: (slot: number, muted: boolean) => void;
  readonly onSoloChange?: (slot: number, solo: boolean) => void;
  readonly onSetMasterGain?: (gain: number) => void;
  readonly onSetMasterBalance?: (balance: number) => void;
  readonly onToggleMasterFx?: (index: number, bypassed: boolean) => void;
  readonly onOpenMaster?: () => void;
}

export function GridView({
  model,
  metersUrl = "",
  loading = false,
  masterGain = 1,
  masterBalance = 0,
  masterFx = [],
  masterSelected = false,
  onSelectTrack,
  onToggleTrackFx,
  onSetTrackVolume,
  onRenameTrack,
  onPanChange,
  onMuteChange,
  onSoloChange,
  onSetMasterGain,
  onSetMasterBalance,
  onToggleMasterFx,
  onOpenMaster,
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
                {...(onToggleTrackFx !== undefined ? { onToggleTrackFx } : {})}
                {...(onSetTrackVolume !== undefined
                  ? { onSetTrackVolume }
                  : {})}
                {...(onRenameTrack !== undefined ? { onRenameTrack } : {})}
                {...(onPanChange !== undefined ? { onPanChange } : {})}
                {...(onMuteChange !== undefined ? { onMuteChange } : {})}
                {...(onSoloChange !== undefined ? { onSoloChange } : {})}
              />
            )}

            <MasterTrack
              gain={masterGain}
              balance={masterBalance}
              fx={masterFx}
              selected={masterSelected}
              onSetGain={onSetMasterGain}
              onSetBalance={onSetMasterBalance}
              onToggleFx={onToggleMasterFx}
              onOpen={onOpenMaster}
            />
          </div>
        </TrackMeterProvider>
      )}
    </section>
  );
}
