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
      className={`[&.master-track]:flex-[0_0_168px] [&.master-track]:w-[168px] [&.master-track]:min-h-[0] max-[1100px]:[&.master-track]:basis-[150px] max-[1100px]:[&.master-track]:w-[150px] max-[900px]:[&.master-track]:basis-[132px] max-[900px]:[&.master-track]:w-[132px] grid grid-rows-[minmax(72px,_auto)_minmax(40px,_auto)_minmax(0,_1fr)] min-w-[0] min-h-[0] h-[100%] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] [transition:border-color_100ms_linear] max-[900px]:[scroll-snap-align:start] pointer-coarse:grid-rows-[minmax(104px,_auto)_minmax(44px,_auto)_minmax(0,_1fr)] motion-reduce:[transition:none] motion-reduce:animate-none [.stage\_\_mixer_&]:grid-rows-[minmax(52px,_auto)_minmax(40px,_auto)_minmax(0,_1fr)] track-grid__column${track.selected ? " [border-color:var(--ih-accent)] [outline:1px_solid_var(--ih-accent)] -outline-offset-[2px] track-grid__column--selected" : ""} [&[data-effect-drop-over=true]]:[border-color:var(--ih-accent-bright)] [&[data-effect-drop-over=true]]:[outline:2px_solid_var(--ih-accent-bright)] [&[data-effect-drop-over=true]]:-outline-offset-[2px]`}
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
      />

      <TrackVolumeFader track={track} onSetTrackVolume={onSetTrackVolume} />
    </section>
  );
}
