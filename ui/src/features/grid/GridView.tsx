import type { ReactElement } from "react";

import type { GridModel } from "./model";
import { MasterTrack } from "./MasterTrack";
import type { MasterFxEntry } from "./MasterFxToggle";
import { MasterTrackSkeleton, TrackGridSkeleton } from "./TrackGridSkeleton";
import { TrackGridTable } from "./TrackGridTable";
import { TrackMeterProvider } from "./TrackMeterProvider";
import "./grid.css";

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
      className="grid"
      aria-label="Instrument grid"
      aria-busy={loading}
      data-testid="instrument-grid"
      data-layout={model.layout}
      data-armed-slot={model.armedSlot}
      data-loading={loading ? "true" : "false"}
    >
      {loading ? (
        <div className="grid__stage">
          <TrackGridSkeleton />
          <MasterTrackSkeleton />
        </div>
      ) : (
        <TrackMeterProvider url={metersUrl}>
          <div className="grid__stage">
            {model.tracks.length === 0 ? (
              <div className="grid__scroll">
                <div className="grid__empty" data-testid="grid-empty">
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
