import type { ReactElement } from "react";

import type { RemoteModel } from "../utils/model";
import { TrackButton } from "./track-button";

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
      className="flex flex-auto min-h-[0] remote__tracks"
      aria-label="Tracks"
      data-testid="remote-tracks"
    >
      {loading ? (
        <div
          className="flex flex-auto items-center justify-center min-h-[12rem] p-[var(--ih-space-4)_var(--ih-space-2)] [border:1px_solid_var(--remote-line)] rounded-[var(--ih-radius)] [background:var(--ab-inset)] text-[var(--remote-muted)] text-[12px] text-center [.remote[data-contrast=high]_&]:[border-color:#ffffff] [.remote[data-contrast=high]_&]:text-[#ffffff] remote__tracks-loading"
          role="status"
          aria-busy="true"
        >
          Loading tracks…
        </div>
      ) : model.patches.length === 0 ? (
        <div
          className="flex flex-auto items-center justify-center min-h-[12rem] p-[var(--ih-space-4)_var(--ih-space-2)] [border:1px_solid_var(--remote-line)] rounded-[var(--ih-radius)] [background:var(--ab-inset)] text-[var(--remote-muted)] text-[12px] text-center [.remote[data-contrast=high]_&]:[border-color:#ffffff] [.remote[data-contrast=high]_&]:text-[#ffffff] remote__tracks-empty"
          data-testid="remote-empty"
        >
          No tracks in this set yet.
        </div>
      ) : (
        <div
          className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] grid-rows-[repeat(4,_minmax(0,_1fr))] gap-[var(--remote-gap)] w-[100%] min-h-[0] min-[700px]:grid-cols-[repeat(4,_minmax(0,_1fr))] min-[700px]:grid-rows-[repeat(2,_minmax(0,_1fr))] max-[430px]:gap-[6px] remote__track-grid"
          data-testid="remote-track-grid"
        >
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
