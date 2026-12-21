import type { CSSProperties, ReactElement } from "react";

import type {
  ControlArrangementAudioAsset,
  ControlArrangementClip,
  ControlWaveformPeak,
} from "../../api/client";
import type { ArrangementLaneTrack } from "./arrangementTypes";
import { ClipBlock } from "./ClipBlock";

interface TrackLaneProps {
  readonly track: ArrangementLaneTrack;
  readonly clips: readonly ControlArrangementClip[];
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly selectedClipId: string | null;
  readonly audioAssets: readonly ControlArrangementAudioAsset[];
  readonly peaks: Readonly<Record<string, readonly ControlWaveformPeak[]>>;
  readonly onSelectClip: (clipId: string | null) => void;
  readonly onLoadPeaks: (assetId: string) => void;
}

export function TrackLane({
  track,
  clips,
  ppq,
  pixelsPerQuarter,
  selectedClipId,
  audioAssets,
  peaks,
  onSelectClip,
  onLoadPeaks,
}: TrackLaneProps): ReactElement {
  return (
    <div
      className={`arrangement-lane${track.empty ? " arrangement-lane--empty" : ""}`}
      data-testid="arrangement-lane"
      data-track-index={track.index}
      data-track-id={track.id}
      data-colour={track.colour}
      data-clip-count={clips.length}
      style={{ "--track-colour": track.colour } as CSSProperties}
      onClick={() => {
        onSelectClip(null);
      }}
    >
      {track.empty ? (
        <span className="arrangement-lane__empty" aria-hidden="true">
          Empty track
        </span>
      ) : null}
      {clips.map((clip) => (
        <ClipBlock
          key={clip.id}
          clip={clip}
          trackColour={track.colour}
          ppq={ppq}
          pixelsPerQuarter={pixelsPerQuarter}
          selected={selectedClipId === clip.id}
          audioAssets={audioAssets}
          peaks={clip.type === "audio" ? peaks[clip.assetId] : undefined}
          onSelect={onSelectClip}
          onLoadPeaks={onLoadPeaks}
        />
      ))}
    </div>
  );
}
