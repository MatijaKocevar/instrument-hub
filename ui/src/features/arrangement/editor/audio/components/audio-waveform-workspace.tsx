import { useMemo } from "react";
import type { CSSProperties, ReactElement } from "react";

import type {
  ControlArrangementAudioAsset,
  ControlArrangementAudioClip,
  ControlTransport,
} from "../../../../../api/client";
import {
  buildWaveformColumns,
  type PeakSanitization,
} from "../../../utils/audio-waveform";
import { safeClipColour } from "../../../utils/arrangement-model";
import { tickToX } from "../../midi/utils/midi-roll-geometry";
import type { TimeSignature } from "../../../utils/timeline-model";
import type { AudioWaveState } from "../utils/audio-wave-state";
import { audioGridMetricsFor } from "../utils/audio-editor-geometry";
import { AudioEditorPlayhead } from "./audio-editor-playhead";
import { AudioWaveformHandles } from "./audio-waveform-handles";
import { AudioWaveformPlaceholder } from "./audio-waveform-placeholder";
import { AudioWaveformRuler } from "./audio-waveform-ruler";
import { AudioWaveformSvg } from "./audio-waveform-svg";
import type { AudioEditorDragController } from "../hooks/use-audio-editor-drag";
import type { AudioEditorViewport } from "../hooks/use-audio-editor-viewport";

const WAVEFORM_COLUMN_WIDTH = 2;

interface AudioWaveformWorkspaceProps {
  readonly clip: ControlArrangementAudioClip;
  readonly asset: ControlArrangementAudioAsset | undefined;
  readonly sanitized: PeakSanitization;
  readonly waveState: AudioWaveState;
  readonly viewport: AudioEditorViewport;
  readonly drag: AudioEditorDragController;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly transport: ControlTransport | null;
  readonly onSeek: (absoluteTick: number) => void;
  readonly onRetryPeaks: () => void;
}

export function AudioWaveformWorkspace({
  clip,
  asset,
  sanitized,
  waveState,
  viewport,
  drag,
  ppq,
  timeSignature,
  snapEnabled,
  snapTicks,
  transport,
  onSeek,
  onRetryPeaks,
}: AudioWaveformWorkspaceProps): ReactElement {
  const { gridRef, zoom, scrollLeft, viewportWidth, contentWidth } = viewport;
  const metrics = useMemo(
    () =>
      audioGridMetricsFor(
        clip.startTick,
        ppq,
        zoom,
        timeSignature,
        snapEnabled,
        snapTicks,
      ),
    [clip.startTick, ppq, zoom, timeSignature, snapEnabled, snapTicks],
  );
  const lineStyle = useMemo(
    () =>
      ({
        backgroundImage: [
          "linear-gradient(to right, rgba(0,0,0,0.45) 1px, transparent 1px)",
          "linear-gradient(to right, rgba(0,0,0,0.24) 1px, transparent 1px)",
          ...(metrics.showGrid
            ? [
                "linear-gradient(to right, rgba(0,0,0,0.13) 1px, transparent 1px)",
              ]
            : []),
        ].join(","),
        backgroundSize: `${String(metrics.barPx)}px 100%, ${String(metrics.beatPx)}px 100%${metrics.showGrid ? `, ${String(metrics.gridPx)}px 100%` : ""}`,
        backgroundPosition: `${String(metrics.barOffsetPx)}px 0, ${String(metrics.beatOffsetPx)}px 0${metrics.showGrid ? `, ${String(metrics.gridOffsetPx)}px 0` : ""}`,
      }) as CSSProperties,
    [metrics],
  );
  const visibleStartPx = Math.max(0, scrollLeft - 16);
  const visibleEndPx = Math.min(
    contentWidth,
    scrollLeft + Math.max(viewportWidth, 320) + 16,
  );
  const visibleStartTick =
    (visibleStartPx / Math.max(1, contentWidth)) * clip.lengthTicks;
  const visibleEndTick =
    (visibleEndPx / Math.max(1, contentWidth)) * clip.lengthTicks;
  const columns = useMemo(() => {
    if (waveState.kind !== "ready") return [];

    return buildWaveformColumns({
      peaks: sanitized.peaks,
      peakBucketFrames: asset?.peakBucketFrames ?? 0,
      assetLengthSamples: asset?.lengthSamples ?? 0,
      clip,
      referenceMax: sanitized.maxAbs,
      contentWidthPx: contentWidth,
      startPx: visibleStartPx,
      endPx: visibleEndPx,
      columnWidthPx: WAVEFORM_COLUMN_WIDTH,
    });
  }, [
    asset?.lengthSamples,
    asset?.peakBucketFrames,
    clip,
    contentWidth,
    sanitized,
    visibleEndPx,
    visibleStartPx,
    waveState.kind,
  ]);
  const guideLeft =
    drag.guideTick === null
      ? null
      : Math.max(
          0,
          Math.min(
            contentWidth,
            tickToX(drag.guideTick - clip.startTick, ppq, zoom),
          ),
        );
  const channelShort =
    asset?.channels === 1 ? "M" : asset?.channels === 2 ? "L/R" : "";
  const waveColour = safeClipColour(clip.colour, "var(--ab-blue)");

  return (
    <div
      className="grid flex-auto grid-cols-[var(--aw-gutter-width)_minmax(0,_1fr)] grid-rows-[var(--aw-ruler-height)_minmax(0,_1fr)] min-w-[0] min-h-[0] audio-waveform-editor__workspace"
      data-testid="audio-editor-workspace"
    >
      <div
        className="flex min-w-[0] flex-col items-center justify-center gap-[3px] border-r border-b border-[var(--ab-line)] bg-[var(--ab-stage)] text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] select-none audio-waveform-editor__corner"
        aria-hidden="true"
      >
        Time
      </div>
      <div className="relative min-w-[0] overflow-hidden border-b border-[var(--ab-line)] bg-[var(--ab-stage)] audio-waveform-editor__ruler-viewport">
        <div
          className="relative h-[100%] [will-change:transform] audio-waveform-editor__ruler-content"
          style={{
            width: contentWidth,
            transform: `translateX(${String(-scrollLeft)}px)`,
          }}
        >
          <AudioWaveformRuler
            clipStartTick={clip.startTick}
            lengthTicks={clip.lengthTicks}
            ppq={ppq}
            pixelsPerQuarter={zoom}
            timeSignature={timeSignature}
            snapEnabled={snapEnabled}
            snapTicks={snapTicks}
            onSeek={(relativeTick) => {
              onSeek(clip.startTick + relativeTick);
            }}
          />
        </div>
      </div>

      <div
        className="flex min-w-[0] flex-col items-center justify-center gap-[3px] border-r border-[var(--ab-line)] bg-[var(--ab-stage)] text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] select-none audio-waveform-editor__gutter"
        data-testid="audio-editor-gutter"
        data-channels={asset?.channels ?? ""}
        aria-hidden="true"
      >
        <span>Wave</span>
        {channelShort.length > 0 ? (
          <span className="border border-[var(--ab-line)] bg-[var(--ab-row)] px-[3px] py-[1px] text-[8px] tracking-[0] text-[var(--ab-muted)] [font-family:var(--ih-mono)] normal-case audio-waveform-editor__gutter-channel">
            {channelShort}
          </span>
        ) : null}
      </div>

      <div
        ref={gridRef}
        className="relative min-w-[0] min-h-[0] overflow-x-auto overflow-y-hidden [overscroll-behavior:contain] bg-[var(--ab-row)] [scrollbar-width:thin] audio-waveform-editor__grid-viewport"
        data-testid="audio-editor-grid-viewport"
        data-scroll-left={Math.round(scrollLeft)}
        data-content-width={Math.round(contentWidth)}
        data-viewport-width={Math.round(viewportWidth)}
        data-pixels-per-quarter={zoom}
        onScroll={viewport.onGridScroll}
      >
        <div
          className="relative h-[100%] min-h-[100%] select-none [-webkit-user-select:none] [touch-action:none] audio-waveform-editor__content"
          data-testid="audio-editor-content"
          data-clip-id={clip.id}
          data-length-ticks={clip.lengthTicks}
          data-content-width={Math.round(contentWidth)}
          data-wave-state={waveState.kind}
          data-column-count={columns.length}
          data-visible-start-tick={Math.round(visibleStartTick)}
          data-visible-end-tick={Math.round(visibleEndTick)}
          data-drag-mode={drag.dragMode ?? ""}
          style={
            {
              width: contentWidth,
              "--aw-wave-colour": waveColour,
            } as CSSProperties
          }
        >
          <div
            className="pointer-events-none absolute inset-[0] z-[1] audio-waveform-editor__grid-lines"
            data-testid="audio-editor-grid-lines"
            data-bar-px={metrics.barPx}
            data-beat-px={metrics.beatPx}
            data-grid-px={metrics.gridPx}
            style={lineStyle}
            aria-hidden="true"
          />
          {waveState.kind === "ready" ? (
            <AudioWaveformSvg
              columns={columns}
              gainDb={clip.gainDb}
              fadeInTicks={clip.fadeInTicks}
              fadeOutTicks={clip.fadeOutTicks}
              ppq={ppq}
              pixelsPerQuarter={zoom}
              contentWidth={contentWidth}
            />
          ) : null}
          <AudioWaveformHandles
            clip={clip}
            ppq={ppq}
            pixelsPerQuarter={zoom}
            contentWidth={contentWidth}
            dragMode={drag.dragMode}
            onTrimStart={drag.beginTrimStart}
            onTrimEnd={drag.beginTrimEnd}
            onFadeIn={drag.beginFadeIn}
            onFadeOut={drag.beginFadeOut}
          />
          {guideLeft !== null && drag.guideTick !== null ? (
            <div
              className="pointer-events-none absolute top-[0] bottom-[0] z-[5] w-[0] [border-left:1px_dashed_var(--ab-orange)] audio-waveform-editor__guide"
              data-testid="audio-editor-snap-guide"
              data-tick={drag.guideTick}
              style={{ left: guideLeft }}
              aria-hidden="true"
            />
          ) : null}
          <AudioEditorPlayhead
            transport={transport}
            clipStartTick={clip.startTick}
            lengthTicks={clip.lengthTicks}
            ppq={ppq}
            pixelsPerQuarter={zoom}
          />
        </div>
      </div>

      {waveState.kind !== "ready" ? (
        <AudioWaveformPlaceholder
          waveState={waveState}
          onRetry={onRetryPeaks}
        />
      ) : null}
    </div>
  );
}
