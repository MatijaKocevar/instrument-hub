import { useMemo } from "react";
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactElement,
} from "react";

import type {
  ControlArrangementAudioAsset,
  ControlArrangementClip,
  ControlRecordingState,
  ControlTransport,
  ControlWaveformPeak,
} from "../../../api/client";
import type {
  ArrangementLaneTrack,
  TrackClipMap,
} from "../types/arrangement-types";
import type { DragPreviewState, MarqueeRect } from "../types/editing-types";
import { formatBarBeat } from "../utils/tick-labels";
import { Playhead } from "./playhead";
import {
  isRecordingBusyPhase,
  type RecordingPhase,
  type RecordingTrackPreview,
} from "../utils/recording-model";
import { RecordingOverlay } from "./recording-overlay";
import { TimelineRuler } from "./timeline-ruler";
import {
  barTicksFor,
  beatTicksFor,
  tickToPx,
  type TimeSignature,
} from "../utils/timeline-model";
import { TrackLane } from "./track-lane";
import { LoopRegion } from "../transport/components/loop-region";
import type { LoopRange } from "../transport/utils/transport-model";
import { useTimelineDragView } from "../hooks/use-timeline-drag-view";
import type { TimelineViewportModel } from "../hooks/use-timeline-viewport";

interface TimelineViewportProps {
  readonly viewport: TimelineViewportModel;
  readonly tracks: readonly ArrangementLaneTrack[];
  readonly clipMap: TrackClipMap;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly transport: ControlTransport | null;
  readonly recording: ControlRecordingState | null;
  readonly recordingPhase: RecordingPhase;
  readonly recordingPreviews: ReadonlyMap<string, RecordingTrackPreview>;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly selectedClipIds: readonly string[];
  readonly editingLocked: boolean;
  readonly collapsedTrackIds: ReadonlySet<string>;
  readonly drag: DragPreviewState | null;
  readonly marquee: MarqueeRect | null;
  readonly audioAssets: readonly ControlArrangementAudioAsset[];
  readonly peaks: Readonly<Record<string, readonly ControlWaveformPeak[]>>;
  readonly peakErrors: Readonly<Record<string, string>>;
  readonly onClipPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    clip: ControlArrangementClip,
  ) => void;
  readonly onTrimPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    clip: ControlArrangementClip,
    edge: "start" | "end",
  ) => void;
  readonly onClipContextMenu: (
    event: ReactMouseEvent<HTMLElement>,
    clip: ControlArrangementClip,
  ) => void;
  readonly onLanePointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    track: ArrangementLaneTrack,
  ) => void;
  readonly onLaneContextMenu: (
    event: ReactMouseEvent<HTMLElement>,
    track: ArrangementLaneTrack,
  ) => void;
  readonly onSelectClipKeyboard: (clipId: string) => void;
  readonly onClipDoubleClick: (
    event: ReactMouseEvent<HTMLElement>,
    clip: ControlArrangementClip,
  ) => void;
  readonly onSeek: (tick: number) => void;
  readonly onLoopCommit: (range: LoopRange) => void;
  readonly onLoadPeaks: (assetId: string) => void;
}

export function TimelineViewport({
  viewport,
  tracks,
  clipMap,
  ppq,
  timeSignature,
  transport,
  recording,
  recordingPhase,
  recordingPreviews,
  snapEnabled,
  snapTicks,
  selectedClipIds,
  editingLocked,
  collapsedTrackIds,
  drag,
  marquee,
  audioAssets,
  peaks,
  peakErrors,
  onClipPointerDown,
  onTrimPointerDown,
  onClipContextMenu,
  onLanePointerDown,
  onLaneContextMenu,
  onSelectClipKeyboard,
  onClipDoubleClick,
  onSeek,
  onLoopCommit,
  onLoadPeaks,
}: TimelineViewportProps): ReactElement {
  const { visibleRange, pixelsPerQuarter, contentTicks } = viewport;
  const contentWidth = Math.max(
    1,
    tickToPx(contentTicks, ppq, pixelsPerQuarter),
  );
  const beatPx = tickToPx(
    beatTicksFor(ppq, timeSignature),
    ppq,
    pixelsPerQuarter,
  );
  const barPx = tickToPx(
    barTicksFor(ppq, timeSignature),
    ppq,
    pixelsPerQuarter,
  );

  const rendered = useMemo(() => {
    const byTrack = new Map<string, ControlArrangementClip[]>();
    let count = 0;

    for (const track of tracks) {
      const clips = (clipMap.byTrack.get(track.id) ?? []).filter(
        (clip) =>
          clip.startTick <= visibleRange.endTick &&
          clip.startTick + clip.lengthTicks >= visibleRange.startTick,
      );

      byTrack.set(track.id, clips);
      count += clips.length;
    }

    return { byTrack, count };
  }, [clipMap, tracks, visibleRange]);

  const contentStyle = {
    width: contentWidth,
    "--beat-px": `${Math.max(1, beatPx)}px`,
    "--bar-px": `${Math.max(1, barPx)}px`,
  } as CSSProperties;
  const dragView = useTimelineDragView({
    drag,
    renderedByTrack: rendered.byTrack,
    ppq,
    pixelsPerQuarter,
  });

  return (
    <div
      className="max-[640px]:flex-none max-[640px]:w-[100%] relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-[var(--ab-row)] arrangement-timeline"
      data-help-title="Arrangement timeline"
      data-help-body="Clips appear on track lanes. Drag clips to move them, drag their edges to trim, or drag empty space to marquee-select."
      data-testid="arrangement-timeline"
      data-drag-mode={drag?.mode ?? ""}
      data-drag-clip-id={drag?.clipId ?? ""}
      data-drag-blocked={drag?.blocked === true ? "true" : "false"}
      data-marquee={marquee !== null ? "true" : "false"}
    >
      <div
        ref={viewport.viewportRef}
        className="[.arrangement-timeline[data-drag-mode=move]_&]:cursor-grabbing [.arrangement-timeline[data-drag-mode^=trim]_&]:cursor-ew-resize [.arrangement-timeline[data-drag-blocked=true]_&]:cursor-not-allowed w-full max-w-full min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-hidden [overscroll-behavior-x:contain] [scrollbar-width:thin] [-webkit-overflow-scrolling:touch] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:-outline-offset-[1px] arrangement-timeline__viewport"
        data-testid="arrangement-timeline-viewport"
        tabIndex={0}
        aria-label="Arrangement timeline"
        data-ppq={ppq}
        data-pixels-per-quarter={pixelsPerQuarter}
        data-scroll-left={Math.round(viewport.scrollLeft)}
        data-content-ticks={Math.round(contentTicks)}
        data-visible-start-tick={Math.round(visibleRange.startTick)}
        data-visible-end-tick={Math.round(visibleRange.endTick)}
        data-rendered-clips={rendered.count}
        data-total-clips={clipMap.total}
      >
        <div
          className="relative flex min-h-[100%] select-none flex-col [-webkit-user-select:none] arrangement-timeline__content"
          data-testid="arrangement-timeline-content"
          style={contentStyle}
        >
          <TimelineRuler
            visibleRange={visibleRange}
            ppq={ppq}
            pixelsPerQuarter={pixelsPerQuarter}
            timeSignature={timeSignature}
            snapEnabled={snapEnabled}
            snapTicks={snapTicks}
            onSeek={onSeek}
          />
          <div
            className="relative arrangement-lanes"
            data-testid="arrangement-lanes"
          >
            {tracks.map((track) => (
              <TrackLane
                key={track.id}
                track={track}
                clips={dragView.clipsForTrack(track.id)}
                ppq={ppq}
                pixelsPerQuarter={pixelsPerQuarter}
                selectedClipIds={selectedClipIds}
                draggingClipIds={dragView.draggingClipIds}
                trimmingClipId={dragView.trimClipId}
                editingLocked={editingLocked}
                collapsed={collapsedTrackIds.has(track.id)}
                dropFeedback={dragView.feedbackForTrack(track)}
                dragGhost={dragView.ghostForTrack(track.id)}
                audioAssets={audioAssets}
                peaks={peaks}
                peakErrors={peakErrors}
                recordingPhase={recordingPhase}
                recordingPreview={recordingPreviews.get(track.id)}
                onClipPointerDown={onClipPointerDown}
                onTrimPointerDown={onTrimPointerDown}
                onClipContextMenu={onClipContextMenu}
                onLanePointerDown={onLanePointerDown}
                onLaneContextMenu={onLaneContextMenu}
                onSelectClipKeyboard={onSelectClipKeyboard}
                onClipDoubleClick={onClipDoubleClick}
                onLoadPeaks={onLoadPeaks}
              />
            ))}
          </div>
          {marquee !== null ? (
            <div
              className="absolute z-[6] border border-[var(--ab-orange)] bg-[rgb(255_165_41_/_12%)] pointer-events-none arrangement-marquee"
              data-testid="arrangement-marquee"
              style={{
                left: marquee.left,
                top: marquee.top,
                width: marquee.width,
                height: marquee.height,
              }}
            />
          ) : null}
          {dragView.guideLeft !== null && drag !== null ? (
            <div
              className="absolute top-[0] bottom-[0] z-[7] w-[0] border-l border-dashed border-[var(--ab-orange)] pointer-events-none arrangement-snap-guide"
              data-testid="arrangement-snap-guide"
              data-tick={drag.guideTick}
              data-mode={drag.mode}
              style={{ left: dragView.guideLeft }}
            >
              <span className="absolute top-[calc(var(--arrangement-ruler-height)_+_3px)] left-[4px] p-[1px_4px] border border-[var(--ab-orange)] bg-[var(--ab-deep)] text-[var(--ab-orange)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] whitespace-nowrap arrangement-snap-guide__label">
                {formatBarBeat(drag.guideTick, ppq, timeSignature)}
              </span>
            </div>
          ) : null}
          {transport !== null ? (
            <LoopRegion
              loop={transport.loop}
              ppq={ppq}
              pixelsPerQuarter={pixelsPerQuarter}
              snapEnabled={snapEnabled}
              snapTicks={snapTicks}
              locked={isRecordingBusyPhase(recordingPhase)}
              onCommit={onLoopCommit}
            />
          ) : null}
          <div
            className="pointer-events-none flex-auto arrangement-lanes-filler"
            aria-hidden="true"
            style={{
              minHeight: "var(--arrangement-lane-height)",
              backgroundImage:
                "linear-gradient(to right, rgb(20 20 20 / 65%) 1px, transparent 1px), linear-gradient(to right, rgb(20 20 20 / 28%) 1px, transparent 1px), repeating-linear-gradient(to bottom, #323232 0, #323232 calc(var(--arrangement-lane-height) - 1px), #141414 calc(var(--arrangement-lane-height) - 1px), #141414 var(--arrangement-lane-height))",
              backgroundSize:
                "var(--bar-px) 100%, var(--beat-px) 100%, 100% var(--arrangement-lane-height)",
            }}
          />
          <Playhead
            transport={transport}
            ppq={ppq}
            pixelsPerQuarter={pixelsPerQuarter}
          />
        </div>
      </div>
      <RecordingOverlay
        phase={recordingPhase}
        recording={recording}
        transport={transport}
        ppq={ppq}
        bpm={transport?.bpm ?? 120}
      />
    </div>
  );
}
