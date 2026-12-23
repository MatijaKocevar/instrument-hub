import { utilityClasses } from "../../../class-variants";
import { variantClass } from "../../../class-variants";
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
} from "../../../api/client";
import { safeClipColour, withAlpha } from "../utils/arrangement-model";
import { AudioClipPreview } from "./audio-clip-preview";
import { MidiClipPreview } from "./midi-clip-preview";
import { sameAudioAsset, sameClip } from "./prop-equality";
import { tickToPx } from "../utils/timeline-model";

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

function clipTextColour(hex: string): string {
  const value = safeClipColour(hex, "#5480e4").slice(1);
  const full =
    value.length === 3
      ? value
          .split("")
          .map((part) => part + part)
          .join("")
      : value.slice(0, 6);
  const channels = [0, 2, 4].map((offset) =>
    parseInt(full.slice(offset, offset + 2), 16),
  );
  const [r = 0, g = 0, b = 0] = channels.map((channel) => {
    const unit = channel / 255;
    return unit <= 0.03928
      ? unit / 12.92
      : Math.pow((unit + 0.055) / 1.055, 2.4);
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;

  return luminance < 0.18 ? "#f3f3f3" : "#191919";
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
  const colour = safeClipColour(
    trackColour,
    safeClipColour(clip.colour, "#5480e4"),
  );
  const left = tickToPx(clip.startTick, ppq, pixelsPerQuarter);
  const width = Math.max(4, tickToPx(clip.lengthTicks, ppq, pixelsPerQuarter));
  const asset =
    clip.type === "audio"
      ? audioAssets.find((candidate) => candidate.id === clip.assetId)
      : undefined;
  const classes = [
    "arrangement-clip",
    `${variantClass("arrangement-clip--", clip.type)} arrangement-clip--${clip.type}`,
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
    "--clip-bg": withAlpha(colour, 0.88),
    "--clip-bg-strong": colour,
    "--clip-border": withAlpha(colour, 1),
    "--clip-text": clipTextColour(colour),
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
      className={utilityClasses(classes)}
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
      data-help-title={clip.name}
      data-help-body={`${clip.type === "midi" ? "MIDI" : "Audio"} clip. Click to select, drag to move, drag the edges to trim, or double-click to open the clip editor.`}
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
        className="absolute top-[0] bottom-[0] z-[4] block w-[5px] [background:var(--ab-orange)] opacity-[0] cursor-ew-resize [touch-action:none] [transition:opacity_70ms_linear] [.arrangement-clip:hover_&]:opacity-[0.92] [.arrangement-clip--selected_&]:opacity-[0.92] [.arrangement-clip--trimming_&]:opacity-[0.92] [&[data-disabled=true]]:cursor-not-allowed [&[data-disabled=true]]:opacity-[0.2] motion-reduce:[transition:none] arrangement-clip__trim left-[0] arrangement-clip__trim--start"
        data-testid="clip-trim-start"
        data-clip-id={clip.id}
        data-disabled={editingLocked ? "true" : "false"}
        title={
          editingLocked
            ? "Stop recording to trim clips"
            : "Drag to trim clip start"
        }
        data-help="Drag the clip's left edge to trim its start."
        onPointerDown={(event) => {
          onTrimPointerDown(event, clip, "start");
        }}
      />
      <span
        className="absolute top-[0] bottom-[0] z-[4] block w-[5px] [background:var(--ab-orange)] opacity-[0] cursor-ew-resize [touch-action:none] [transition:opacity_70ms_linear] [.arrangement-clip:hover_&]:opacity-[0.92] [.arrangement-clip--selected_&]:opacity-[0.92] [.arrangement-clip--trimming_&]:opacity-[0.92] [&[data-disabled=true]]:cursor-not-allowed [&[data-disabled=true]]:opacity-[0.2] motion-reduce:[transition:none] arrangement-clip__trim right-[0] arrangement-clip__trim--end"
        data-testid="clip-trim-end"
        data-clip-id={clip.id}
        data-disabled={editingLocked ? "true" : "false"}
        title={
          editingLocked
            ? "Stop recording to trim clips"
            : "Drag to trim clip end"
        }
        data-help="Drag the clip's right edge to trim its end."
        onPointerDown={(event) => {
          onTrimPointerDown(event, clip, "end");
        }}
      />
      <div className="flex items-center gap-[3px] h-[16px] flex-[0_0_16px] px-[4px] border-b border-[rgb(25_25_25_/_28%)] text-[10px] leading-[1] arrangement-clip__head">
        <span
          className="inline-grid [place-items:center] w-[11px] h-[11px] flex-none border border-[rgb(25_25_25_/_50%)] bg-[rgb(25_25_25_/_22%)] text-[8px] font-bold text-[var(--clip-text,#191919)] [font-family:var(--ih-mono)] arrangement-clip__icon"
          aria-hidden="true"
        >
          {clip.type === "midi" ? "M" : "A"}
        </span>
        <span className="overflow-hidden flex-[1] text-[10px] font-bold text-ellipsis whitespace-nowrap arrangement-clip__name">
          {clip.name}
        </span>
        {clip.muted ? (
          <span className="[.arrangement-clip--live_&]:text-[#ffd6d6] flex-none text-[8px] font-bold tracking-[0.04em] uppercase opacity-[0.7] arrangement-clip__muted">
            Muted
          </span>
        ) : null}
      </div>
      <div className="relative flex-auto min-h-[0] p-[1px_2px_2px] text-[var(--clip-text,#191919)] arrangement-clip__body">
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

function sameClipAudioAssets(
  clip: ControlArrangementClip,
  previous: readonly ControlArrangementAudioAsset[],
  next: readonly ControlArrangementAudioAsset[],
): boolean {
  if (clip.type !== "audio" || previous === next) return true;

  const previousAsset = previous.find((asset) => asset.id === clip.assetId);
  const nextAsset = next.find((asset) => asset.id === clip.assetId);

  if (previousAsset === nextAsset) return true;
  if (previousAsset === undefined || nextAsset === undefined) return false;

  return sameAudioAsset(previousAsset, nextAsset);
}

function areClipBlockPropsEqual(
  previous: ClipBlockProps,
  next: ClipBlockProps,
): boolean {
  return (
    sameClip(previous.clip, next.clip) &&
    previous.trackColour === next.trackColour &&
    previous.ppq === next.ppq &&
    previous.pixelsPerQuarter === next.pixelsPerQuarter &&
    previous.selected === next.selected &&
    previous.dragging === next.dragging &&
    previous.trimming === next.trimming &&
    previous.editingLocked === next.editingLocked &&
    sameClipAudioAssets(
      previous.clip,
      previous.audioAssets,
      next.audioAssets,
    ) &&
    previous.peaks === next.peaks &&
    previous.peakError === next.peakError &&
    previous.onPointerDown === next.onPointerDown &&
    previous.onTrimPointerDown === next.onTrimPointerDown &&
    previous.onContextMenu === next.onContextMenu &&
    previous.onKeyboardSelect === next.onKeyboardSelect &&
    previous.onDoubleClick === next.onDoubleClick &&
    previous.onLoadPeaks === next.onLoadPeaks
  );
}

export const ClipBlock = memo(ClipBlockComponent, areClipBlockPropsEqual);
