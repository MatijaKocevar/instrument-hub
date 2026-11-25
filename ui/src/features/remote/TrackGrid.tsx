import type { ReactElement } from "react";

import type { RemoteModel } from "./model";
import { TrackButton } from "./TrackButton";

export interface TrackGridProps {
  readonly model: RemoteModel;
  readonly loading: boolean;
  readonly onSelect: ((slot: number) => void) | undefined;
}

export function TrackGrid({
  model,
  loading,
  onSelect,
}: TrackGridProps): ReactElement {
  return (
    <section
      className="remote__tracks"
      aria-label="Tracks"
      data-testid="remote-tracks"
    >
      {loading ? (
        <div className="remote__tracks-loading" role="status" aria-busy="true">
          Loading tracks…
        </div>
      ) : model.patches.length === 0 ? (
        <div className="remote__tracks-empty" data-testid="remote-empty">
          No tracks in this set yet.
        </div>
      ) : (
        <div className="remote__track-grid" data-testid="remote-track-grid">
          {model.patches.map((patch, index) => (
            <TrackButton
              key={patch.id}
              patch={patch}
              index={index}
              armed={patch.slot === model.armedSlot}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </section>
  );
}
