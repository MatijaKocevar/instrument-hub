import { useEffect, useMemo, useState } from "react";
import type { ReactElement } from "react";

import {
  buildLaneTracks,
  engineSummaryFor,
  groupClipsByTrack,
  ppqOf,
  sharedRouteNames,
  timeSignatureOf,
} from "./arrangementModel";
import type { ArrangementPageProps } from "./arrangementTypes";
import { ArrangementHeader } from "./ArrangementHeader";
import { ArrangementStatus } from "./ArrangementStatus";
import { TimelineViewport } from "./TimelineViewport";
import { TrackHeaderColumn } from "./TrackHeaderColumn";
import { useTimelineViewport } from "./useTimelineViewport";
import "./arrangement.css";
import "./timeline.css";

export function ArrangementPage({
  state,
  midi,
  midiError,
  midiBusy,
  arrangement,
  arrangementLoading,
  arrangementError,
  arrangementPeaks,
  onRetry,
  onReloadMidi,
  onSetMidiInput,
  onLoadPeaks,
}: ArrangementPageProps): ReactElement {
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const tracks = useMemo(
    () => buildLaneTracks(state, arrangement),
    [arrangement, state],
  );
  const clipMap = useMemo(
    () => groupClipsByTrack(arrangement?.clips ?? []),
    [arrangement],
  );
  const sharedRoutes = useMemo(() => sharedRouteNames(tracks), [tracks]);
  const timeSignature = useMemo(() => timeSignatureOf(state), [state]);
  const engine = useMemo(
    () => engineSummaryFor(state, arrangement),
    [arrangement, state],
  );
  const ppq = ppqOf(arrangement);
  const transport = state?.transport ?? null;
  const viewport = useTimelineViewport({
    ppq,
    timeSignature,
    maxClipEndTick: clipMap.maxEndTick,
    loopEndTick: transport?.loop.endTick ?? 0,
  });
  const loading =
    (arrangementLoading || state === null) && arrangement === null;
  const clips = arrangement?.clips ?? [];
  const selectedClip =
    selectedClipId === null
      ? null
      : (clips.find((clip) => clip.id === selectedClipId) ?? null);
  const audioAssets =
    state?.arrangement?.audioAssets ?? arrangement?.audioAssets ?? [];
  const sources = midi?.routingSources ?? [];

  useEffect(() => {
    if (
      selectedClipId !== null &&
      !clips.some((clip) => clip.id === selectedClipId)
    )
      setSelectedClipId(null);
  }, [clips, selectedClipId]);

  return (
    <section
      className="arrangement"
      data-testid="arrangement-page"
      data-engine-state={engine.state}
      data-engine-active={engine.active ? "true" : "false"}
      data-engine-ready={engine.ready ? "true" : "false"}
      data-clip-count={clipMap.total}
    >
      <ArrangementHeader
        engine={engine}
        transport={transport}
        viewport={viewport}
        selectedClipId={selectedClip?.id ?? null}
        selectedClipName={selectedClip?.name ?? null}
      />

      <ArrangementStatus
        engine={engine}
        loading={loading}
        error={arrangementError}
        loaded={arrangement !== null}
        totalClips={clipMap.total}
        onRetry={onRetry}
      />

      {tracks.length === 0 ? (
        <div
          className="arrangement__loading"
          data-testid="arrangement-skeleton"
          aria-hidden="true"
        >
          <span className="arrangement__loading-row" />
          <span className="arrangement__loading-row" />
          <span className="arrangement__loading-row" />
        </div>
      ) : (
        <div className="arrangement__body" data-testid="arrangement-body">
          <TrackHeaderColumn
            tracks={tracks}
            sharedRoutes={sharedRoutes}
            sources={sources}
            midiError={midiError}
            midiBusy={midiBusy}
            onReloadMidi={onReloadMidi}
            onSetMidiInput={onSetMidiInput}
          />
          <TimelineViewport
            viewport={viewport}
            tracks={tracks}
            clipMap={clipMap}
            ppq={ppq}
            timeSignature={timeSignature}
            transport={transport}
            selectedClipId={selectedClip?.id ?? null}
            audioAssets={audioAssets}
            peaks={arrangementPeaks}
            onSelectClip={setSelectedClipId}
            onLoadPeaks={onLoadPeaks}
          />
        </div>
      )}
    </section>
  );
}
