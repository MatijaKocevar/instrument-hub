import { memo } from "react";
import type { CSSProperties, KeyboardEvent, ReactElement } from "react";

import type {
  ControlArrangementAudioAsset,
  ControlArrangementClip,
  ControlWaveformPeak,
} from "../../api/client";
import { safeClipColour, withAlpha } from "./arrangementModel";
import { AudioClipPreview } from "./AudioClipPreview";
import { MidiClipPreview } from "./MidiClipPreview";
import { tickToPx } from "./timelineModel";

interface ClipBlockProps {
  readonly clip: ControlArrangementClip;
  readonly trackColour: string;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly selected: boolean;
  readonly audioAssets: readonly ControlArrangementAudioAsset[];
  readonly peaks: readonly ControlWaveformPeak[] | undefined;
  readonly onSelect: (clipId: string) => void;
  readonly onLoadPeaks: (assetId: string) => void;
}

function ClipBlockImpl({
  clip,
  trackColour,
  ppq,
  pixelsPerQuarter,
  selected,
  audioAssets,
  peaks,
  onSelect,
  onLoadPeaks,
}: ClipBlockProps): ReactElement {
  const colour = safeClipColour(clip.colour, trackColour);
  const left = tickToPx(clip.startTick, ppq, pixelsPerQuarter);
  const width = Math.max(4, tickToPx(clip.lengthTicks, ppq, pixelsPerQuarter));
  const asset =
    clip.type === "audio"
      ? audioAssets.find((candidate) => candidate.id === clip.assetId)
      : undefined;
  const classes = [
    "arrangement-clip",
    `arrangement-clip--${clip.type}`,
    clip.muted ? "arrangement-clip--muted" : "",
    selected ? "arrangement-clip--selected" : "",
  ]
    .filter((entry) => entry.length > 0)
    .join(" ");
  const style = {
    left,
    width,
    "--clip-colour": colour,
    "--clip-bg": withAlpha(colour, 0.28),
    "--clip-bg-strong": withAlpha(colour, 0.42),
    "--clip-border": withAlpha(colour, 0.8),
  } as CSSProperties;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(clip.id);
    }
  };

  return (
    <div
      className={classes}
      style={style}
      data-testid="arrangement-clip"
      data-clip-id={clip.id}
      data-clip-type={clip.type}
      data-track-id={clip.trackId}
      data-start-tick={clip.startTick}
      data-length-ticks={clip.lengthTicks}
      data-muted={clip.muted ? "true" : "false"}
      data-selected={selected ? "true" : "false"}
      role="button"
      tabIndex={0}
      aria-label={`${clip.name} ${clip.type} clip${clip.muted ? ", muted" : ""}`}
      title={`${clip.name} · ${clip.type.toUpperCase()} · bar ${String(
        Math.floor(clip.startTick / (ppq * 4)) + 1,
      )}`}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(clip.id);
      }}
      onKeyDown={onKeyDown}
    >
      <div className="arrangement-clip__head">
        <span className="arrangement-clip__icon" aria-hidden="true">
          {clip.type === "midi" ? "M" : "A"}
        </span>
        <span className="arrangement-clip__name">{clip.name}</span>
        {clip.muted ? (
          <span className="arrangement-clip__muted">Muted</span>
        ) : null}
      </div>
      <div className="arrangement-clip__body">
        {clip.type === "midi" ? (
          <MidiClipPreview clip={clip} />
        ) : (
          <AudioClipPreview
            clip={clip}
            peaks={peaks}
            decodeStatus={asset?.decodeStatus ?? "loading"}
            assetError={asset?.error ?? ""}
            onLoadPeaks={onLoadPeaks}
          />
        )}
      </div>
    </div>
  );
}

export const ClipBlock = memo(ClipBlockImpl);
