import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import type { ArrangementPageProps } from "./arrangementTypes";
import { ArrangementHeader } from "./ArrangementHeader";
import { ArrangementStatus } from "./ArrangementStatus";
import { TimelineViewport } from "./TimelineViewport";
import { TrackHeaderColumn } from "./TrackHeaderColumn";
import { TransportBar } from "./transport/TransportBar";
import { useArrangementData } from "./useArrangementData";
import { useArrangementPrefs } from "./useArrangementPrefs";
import { useArrangementTransport } from "./useArrangementTransport";
import { useTimelineViewport } from "./useTimelineViewport";
import "./arrangement.css";
import "./timeline.css";
import "./transport/transport.css";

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
  onUpdateTransport,
  onSetSnapTicks,
  onUndo,
  onRedo,
  onStartRecording,
  onStopRecording,
}: ArrangementPageProps): ReactElement {
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const prefs = useArrangementPrefs();
  const data = useArrangementData(state, arrangement, midi);
  const viewport = useTimelineViewport({
    ppq: data.ppq,
    timeSignature: data.timeSignature,
    maxClipEndTick: data.clipMap.maxEndTick,
    loopEndTick: data.transport?.loop.endTick ?? 0,
    transport: data.transport,
    followEnabled: prefs.followEnabled,
  });
  const actions = useArrangementTransport({
    transport: data.transport,
    recording: data.recording,
    engine: data.engine,
    ppq: data.ppq,
    viewport,
    prefs,
    canUndo: data.canUndo,
    canRedo: data.canRedo,
    onUpdateTransport,
    onUndo,
    onRedo,
    onStartRecording,
    onStopRecording,
  });
  const loading =
    (arrangementLoading || state === null) && arrangement === null;
  const clips = arrangement?.clips ?? [];
  const selectedClip =
    selectedClipId === null
      ? null
      : (clips.find((clip) => clip.id === selectedClipId) ?? null);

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
      data-engine-state={data.engine.state}
      data-engine-active={data.engine.active ? "true" : "false"}
      data-engine-ready={data.engine.ready ? "true" : "false"}
      data-clip-count={data.clipMap.total}
      data-recording={actions.recordingActive ? "true" : "false"}
      data-tempo-locked={data.transport?.tempoLocked ? "true" : "false"}
    >
      <ArrangementHeader
        engine={data.engine}
        selectedClipId={selectedClip?.id ?? null}
        selectedClipName={selectedClip?.name ?? null}
      />

      <TransportBar
        engine={data.engine}
        transport={data.transport}
        recording={data.recording}
        ppq={data.ppq}
        timeSignature={data.timeSignature}
        viewport={viewport}
        snapEnabled={prefs.snapEnabled}
        snapTicks={data.snapTicks}
        followEnabled={prefs.followEnabled}
        canUndo={data.canUndo}
        canRedo={data.canRedo}
        recordBusy={actions.recordBusy}
        shortcutsOpen={actions.shortcutsOpen}
        onUpdateTransport={onUpdateTransport}
        onSetSnapEnabled={prefs.setSnapEnabled}
        onSetFollowEnabled={prefs.setFollowEnabled}
        onSetSnapTicks={onSetSnapTicks}
        onToggleShortcuts={actions.toggleShortcuts}
        onUndo={actions.undo}
        onRedo={actions.redo}
        onToggleRecord={actions.toggleRecord}
      />

      <ArrangementStatus
        engine={data.engine}
        loading={loading}
        error={arrangementError}
        loaded={arrangement !== null}
        totalClips={data.clipMap.total}
        onRetry={onRetry}
      />

      {data.tracks.length === 0 ? (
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
            tracks={data.tracks}
            sharedRoutes={data.sharedRoutes}
            sources={data.sources}
            midiError={midiError}
            midiBusy={midiBusy}
            onReloadMidi={onReloadMidi}
            onSetMidiInput={onSetMidiInput}
          />
          <TimelineViewport
            viewport={viewport}
            tracks={data.tracks}
            clipMap={data.clipMap}
            ppq={data.ppq}
            timeSignature={data.timeSignature}
            transport={data.transport}
            snapEnabled={prefs.snapEnabled}
            snapTicks={data.snapTicks}
            selectedClipId={selectedClip?.id ?? null}
            audioAssets={data.audioAssets}
            peaks={arrangementPeaks}
            onSelectClip={setSelectedClipId}
            onSeek={actions.seek}
            onLoopCommit={actions.commitLoop}
            onLoadPeaks={onLoadPeaks}
          />
        </div>
      )}
    </section>
  );
}
