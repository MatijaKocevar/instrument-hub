import { useMemo } from "react";
import type { CSSProperties, ReactElement } from "react";

import type {
  ControlArrangementAudioAsset,
  ControlArrangementClip,
  ControlRecordingState,
  ControlTransport,
  ControlWaveformPeak,
} from "../../api/client";
import type { ArrangementLaneTrack, TrackClipMap } from "./arrangementTypes";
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
  readonly selectedClipId: string | null;
  readonly audioAssets: readonly ControlArrangementAudioAsset[];
  readonly peaks: Readonly<Record<string, readonly ControlWaveformPeak[]>>;
  readonly onSelectClip: (clipId: string | null) => void;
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
  selectedClipId,
  audioAssets,
  peaks,
  onSelectClip,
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

  return (
    <div className="arrangement-timeline" data-testid="arrangement-timeline">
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
                clips={rendered.byTrack.get(track.id) ?? []}
                ppq={ppq}
                pixelsPerQuarter={pixelsPerQuarter}
                selectedClipId={selectedClipId}
                audioAssets={audioAssets}
                peaks={peaks}
                recordingPhase={recordingPhase}
                recordingPreview={recordingPreviews.get(track.id)}
                onSelectClip={onSelectClip}
                onLoadPeaks={onLoadPeaks}
              />
            ))}
          </div>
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
