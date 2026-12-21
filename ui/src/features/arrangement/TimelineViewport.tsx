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
} from "../../api/client";
import type { ArrangementLaneTrack, TrackClipMap } from "./arrangementTypes";
import type { DragPreviewState, MarqueeRect } from "./editingTypes";
import { formatBarBeat } from "./model/tickLabels";
import { Playhead } from "./Playhead";
import {
  isRecordingBusyPhase,
  type RecordingPhase,
  type RecordingTrackPreview,
} from "./recordingModel";
import { RecordingOverlay } from "./RecordingOverlay";
import { TimelineRuler } from "./TimelineRuler";
import {
  barTicksFor,
  beatTicksFor,
  tickToPx,
  type TimeSignature,
} from "./timelineModel";
import { TrackLane } from "./TrackLane";
import { LoopRegion } from "./transport/LoopRegion";
import type { LoopRange } from "./transport/transportModel";
import { useTimelineDragView } from "./useTimelineDragView";
import type { TimelineViewportModel } from "./useTimelineViewport";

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
      className="arrangement-timeline"
      data-testid="arrangement-timeline"
      data-drag-mode={drag?.mode ?? ""}
      data-drag-clip-id={drag?.clipId ?? ""}
      data-drag-blocked={drag?.blocked === true ? "true" : "false"}
      data-marquee={marquee !== null ? "true" : "false"}
    >
      <div
        ref={viewport.viewportRef}
        className="arrangement-timeline__viewport"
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
          className="arrangement-timeline__content"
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
          <div className="arrangement-lanes" data-testid="arrangement-lanes">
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
              className="arrangement-marquee"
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
              className="arrangement-snap-guide"
              data-testid="arrangement-snap-guide"
              data-tick={drag.guideTick}
              data-mode={drag.mode}
              style={{ left: dragView.guideLeft }}
            >
              <span className="arrangement-snap-guide__label">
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
