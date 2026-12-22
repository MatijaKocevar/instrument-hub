import { memo } from "react";
import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
  MouseEvent as ReactMouseEvent,
  ReactElement,
} from "react";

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
  readonly dragging: boolean;
  readonly trimming: boolean;
  readonly editingLocked: boolean;
  readonly audioAssets: readonly ControlArrangementAudioAsset[];
  readonly peaks: readonly ControlWaveformPeak[] | undefined;
  readonly peakError: string;
  readonly onPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    clip: ControlArrangementClip,
  ) => void;
  readonly onTrimPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    clip: ControlArrangementClip,
    edge: "start" | "end",
  ) => void;
  readonly onContextMenu: (
    event: ReactMouseEvent<HTMLElement>,
    clip: ControlArrangementClip,
  ) => void;
  readonly onKeyboardSelect: (clipId: string) => void;
  readonly onDoubleClick: (
    event: ReactMouseEvent<HTMLElement>,
    clip: ControlArrangementClip,
  ) => void;
  readonly onLoadPeaks: (assetId: string) => void;
}

function ClipBlockComponent({
  clip,
  trackColour,
  ppq,
  pixelsPerQuarter,
  selected,
  dragging,
  trimming,
  editingLocked,
  audioAssets,
  peaks,
  peakError,
  onPointerDown,
  onTrimPointerDown,
  onContextMenu,
  onKeyboardSelect,
  onDoubleClick,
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
    dragging ? "arrangement-clip--dragging" : "",
    trimming ? "arrangement-clip--trimming" : "",
    editingLocked ? "arrangement-clip--locked" : "",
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
  const loopLength = clip.type === "midi" ? clip.loopLengthTicks : undefined;
  const gain = clip.type === "audio" ? clip.gainDb : undefined;
  const fadeIn = clip.type === "audio" ? clip.fadeInTicks : undefined;
  const fadeOut = clip.type === "audio" ? clip.fadeOutTicks : undefined;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      onKeyboardSelect(clip.id);
    }
  };

  return (
    <div
      className={classes}
      style={style}
      data-testid="arrangement-clip"
      data-clip-id={clip.id}
      data-clip-type={clip.type}
      data-clip-name={clip.name}
      data-track-id={clip.trackId}
      data-start-tick={clip.startTick}
      data-length-ticks={clip.lengthTicks}
      data-colour={colour}
      data-muted={clip.muted ? "true" : "false"}
      data-selected={selected ? "true" : "false"}
      data-loop-length-ticks={loopLength === undefined ? "" : loopLength}
      data-gain-db={gain === undefined ? "" : gain}
      data-fade-in-ticks={fadeIn === undefined ? "" : fadeIn}
      data-fade-out-ticks={fadeOut === undefined ? "" : fadeOut}
      role="button"
      tabIndex={0}
      aria-label={`${clip.name} ${clip.type} clip${clip.muted ? ", muted" : ""}`}
      title={`${clip.name} · ${clip.type.toUpperCase()} · bar ${String(
        Math.floor(clip.startTick / (ppq * 4)) + 1,
      )}${clip.type === "midi" ? " · double-click to edit notes" : ""}`}
      onPointerDown={(event) => {
        onPointerDown(event, clip);
      }}
      onContextMenu={(event) => {
        onContextMenu(event, clip);
      }}
      onDoubleClick={(event) => {
        onDoubleClick(event, clip);
      }}
      onKeyDown={onKeyDown}
    >
      <span
        className="arrangement-clip__trim arrangement-clip__trim--start"
        data-testid="clip-trim-start"
        data-clip-id={clip.id}
        data-disabled={editingLocked ? "true" : "false"}
        title={
          editingLocked
            ? "Stop recording to trim clips"
            : "Drag to trim clip start"
        }
        onPointerDown={(event) => {
          onTrimPointerDown(event, clip, "start");
        }}
      />
      <span
        className="arrangement-clip__trim arrangement-clip__trim--end"
        data-testid="clip-trim-end"
        data-clip-id={clip.id}
        data-disabled={editingLocked ? "true" : "false"}
        title={
          editingLocked
            ? "Stop recording to trim clips"
            : "Drag to trim clip end"
        }
        onPointerDown={(event) => {
          onTrimPointerDown(event, clip, "end");
        }}
      />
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
            asset={asset}
            peaks={peaks}
            peakError={peakError}
            decodeStatus={asset?.decodeStatus ?? "loading"}
            assetError={asset?.error ?? ""}
            onLoadPeaks={onLoadPeaks}
          />
        )}
      </div>
    </div>
  );
}

export const ClipBlock = memo(ClipBlockComponent);
