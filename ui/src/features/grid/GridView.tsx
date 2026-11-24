import type { ReactElement } from "react";

import type { GridModel } from "./model";
import { TrackGridSkeleton } from "./TrackGridSkeleton";
import { TrackGridTable } from "./TrackGridTable";
import { TrackMeterProvider } from "./TrackMeterProvider";
import "./grid.css";

export interface GridViewProps {
  readonly model: GridModel;
  readonly metersUrl?: string;
  readonly loading?: boolean;
  readonly onSelectTrack?: (index: number) => void;
  readonly onToggleTrackFx?: (index: number, hot: number) => void;
  readonly onSetTrackVolume?: (index: number, gain: number) => void;
  readonly onRenameTrack?: (index: number, name: string) => void;
  readonly onPanChange?: (slot: number, pan: number) => void;
  readonly onMuteChange?: (slot: number, muted: boolean) => void;
  readonly onSoloChange?: (slot: number, solo: boolean) => void;
}

export function GridView({
  model,
  metersUrl = "",
  loading = false,
  onSelectTrack,
  onToggleTrackFx,
  onSetTrackVolume,
  onRenameTrack,
  onPanChange,
  onMuteChange,
  onSoloChange,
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
        <TrackGridSkeleton />
      ) : model.tracks.length === 0 ? (
        <div className="grid__empty" data-testid="grid-empty">
          No performance tracks in this set yet.
        </div>
      ) : (
        <TrackMeterProvider url={metersUrl}>
          <TrackGridTable
            model={model}
            {...(onSelectTrack !== undefined ? { onSelectTrack } : {})}
            {...(onToggleTrackFx !== undefined ? { onToggleTrackFx } : {})}
            {...(onSetTrackVolume !== undefined ? { onSetTrackVolume } : {})}
            {...(onRenameTrack !== undefined ? { onRenameTrack } : {})}
            {...(onPanChange !== undefined ? { onPanChange } : {})}
            {...(onMuteChange !== undefined ? { onMuteChange } : {})}
            {...(onSoloChange !== undefined ? { onSoloChange } : {})}
          />
        </TrackMeterProvider>
      )}
    </section>
  );
}
