import type { ReactElement } from "react";

import type { GridTrack } from "../utils/track-model";
import { useEffectDropTarget } from "../hooks/use-effect-drop-target";
import type { TrackGridActions } from "./track-grid-table";
import { TrackChannelControls } from "./track-channel-controls";
import { TrackSelectCell } from "./track-select-cell";
import { TrackVolumeFader } from "./track-volume-fader";

export interface TrackGridRowProps extends TrackGridActions {
  readonly track: GridTrack;
}

export function TrackGridRow({
  track,
  onSelectTrack,
  onSetTrackVolume,
  onRenameTrack,
  onPanChange,
  onMuteChange,
  onSoloChange,
  onDropEffect,
}: TrackGridRowProps): ReactElement {
  const dropRef = useEffectDropTarget<HTMLElement>((payload) => {
    onDropEffect?.(track.index, payload);
  });

  return (
    <section
      className={`grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_minmax(0,1fr)] min-w-[0] min-h-[0] h-[100%] overflow-hidden [border:1px_solid_var(--ab-line)] rounded-[0] [background:var(--ab-row)] [transition:border-color_100ms_linear] max-[900px]:[scroll-snap-align:start] motion-reduce:[transition:none] track-grid__column${track.selected ? " [border-color:var(--ab-orange)] [outline:1px_solid_var(--ab-orange)] -outline-offset-[1px] track-grid__column--selected" : ""} [&[data-effect-drop-over=true]]:[border-color:var(--ab-orange-bright)] [&[data-effect-drop-over=true]]:[outline:2px_solid_var(--ab-orange-bright)] [&[data-effect-drop-over=true]]:-outline-offset-[1px]`}
      ref={dropRef}
      data-effect-drop-target="true"
      role="row"
      data-testid="track-column"
      data-track-index={track.index}
      data-track-id={track.id}
      data-selected={track.selected ? "true" : "false"}
      data-status={track.status}
    >
      <TrackSelectCell
        track={track}
        onSelectTrack={onSelectTrack}
        onRenameTrack={onRenameTrack}
      />

      <TrackChannelControls
        track={track}
        {...(onPanChange !== undefined ? { onPanChange } : {})}
        {...(onMuteChange !== undefined ? { onMuteChange } : {})}
        {...(onSoloChange !== undefined ? { onSoloChange } : {})}
        {...(onSelectTrack !== undefined ? { onArmTrack: onSelectTrack } : {})}
      />

      <TrackVolumeFader track={track} onSetTrackVolume={onSetTrackVolume} />
    </section>
  );
}
