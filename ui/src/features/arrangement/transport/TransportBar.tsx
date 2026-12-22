import type { ReactElement } from "react";

import type {
  ControlRecordingState,
  ControlTransport,
  ControlTransportPatch,
} from "../../../api/client";
import type { ArrangementEngineSummary } from "../arrangementTypes";
import { recordingPhaseOf } from "../recordingModel";
import { RecordingReadout } from "../RecordingReadout";
import type { TimeSignature } from "../timelineModel";
import type { TimelineViewportModel } from "../useTimelineViewport";
import { PositionDisplay } from "./PositionDisplay";
import { ShortcutsHelp } from "./ShortcutsHelp";
import { TempoControl } from "./TempoControl";
import { TimeSignatureControl } from "./TimeSignatureControl";
import { TransportButtons } from "./TransportButtons";
import { TransportOptions } from "./TransportOptions";
import { TransportViewControls } from "./TransportViewControls";

export interface TransportBarProps {
  readonly engine: ArrangementEngineSummary;
  readonly offline: boolean;
  readonly transport: ControlTransport | null;
  readonly recording: ControlRecordingState | null;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly viewport: TimelineViewportModel;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly followEnabled: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly recordBusy: boolean;
  readonly shortcutsOpen: boolean;
  readonly onUpdateTransport: (
    patch: ControlTransportPatch,
  ) => Promise<boolean>;
  readonly onSetSnapEnabled: (enabled: boolean) => void;
  readonly onSetFollowEnabled: (enabled: boolean) => void;
  readonly onSetSnapTicks: (snapTicks: number) => Promise<boolean>;
  readonly onToggleShortcuts: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onStop: () => void;
  readonly onToggleRecord: () => void;
}

export function TransportBar({
  engine,
  offline,
  transport,
  recording,
  ppq,
  timeSignature,
  viewport,
  snapEnabled,
  snapTicks,
  followEnabled,
  canUndo,
  canRedo,
  recordBusy,
  shortcutsOpen,
  onUpdateTransport,
  onSetSnapEnabled,
  onSetFollowEnabled,
  onSetSnapTicks,
  onToggleShortcuts,
  onUndo,
  onRedo,
  onStop,
  onToggleRecord,
}: TransportBarProps): ReactElement {
  const hasTransport = transport !== null;
  const transportDisabled = !hasTransport || offline;
  const playing = transport?.playing === true;
  const countingIn = transport?.countingIn === true;
  const tempoLocked = transport?.tempoLocked === true;
  const recordingState = recordingPhaseOf(recording, transport);
  const recordingActive =
    recordingState === "count-in" ||
    recordingState === "recording" ||
    recordingState === "finalizing";
  const finalizing = recordingState === "finalizing";
  const engineReady =
    !offline &&
    engine.active &&
    engine.ready &&
    engine.state !== "error" &&
    engine.state !== "warming";
  const canPlay =
    hasTransport && !offline && (playing || countingIn || engineReady);
  const playDisabledReason = offline
    ? "Reconnect to the engine to control playback"
    : engine.state === "error"
      ? engine.error.length > 0
        ? engine.error
        : "Arrangement engine reported an error"
      : !engine.active
        ? "Activating arrangement mode…"
        : engine.state === "warming" || !engine.ready
          ? "Preparing instruments…"
          : "Arrangement is not ready to play";
  const recordDisabledReason = engineReady ? null : playDisabledReason;

  const togglePlay = (): void => {
    if (transportDisabled || recordBusy || finalizing) return;

    if (recordingActive) {
      onToggleRecord();
      return;
    }

    if (playing || countingIn) void onUpdateTransport({ playing: false });
    else if (canPlay) void onUpdateTransport({ playing: true });
  };

  const historyDisabled = transportDisabled || recordingActive || finalizing;

  return (
    <div
      className="arrangement-transport-bar"
      data-testid="arrangement-transport-bar"
      data-playing={playing ? "true" : "false"}
      data-recording={recordingActive ? "true" : "false"}
      data-tempo-locked={tempoLocked ? "true" : "false"}
      data-offline={offline ? "true" : "false"}
    >
      <div className="arrangement-transport-bar__main">
        <TransportButtons
          playing={playing}
          countingIn={countingIn}
          canPlay={canPlay}
          playDisabledReason={playDisabledReason}
          recordingActive={recordingActive}
          recordingState={recordingState}
          recordBusy={recordBusy}
          recordDisabledReason={recordDisabledReason}
          loopEnabled={transport?.loop.enabled === true}
          disabled={transportDisabled}
          onTogglePlay={togglePlay}
          onStop={onStop}
          onRewind={() => {
            if (
              transportDisabled ||
              recordingActive ||
              recordBusy ||
              finalizing
            )
              return;

            void onUpdateTransport({ playing: false, ppq: 0 });
          }}
          onToggleRecord={onToggleRecord}
          onToggleLoop={() => {
            if (
              transportDisabled ||
              transport === null ||
              recordingActive ||
              recordBusy ||
              finalizing
            )
              return;

            void onUpdateTransport({
              loop: { enabled: !transport.loop.enabled },
            });
          }}
        />

        <PositionDisplay
          transport={transport}
          ppq={ppq}
          timeSignature={timeSignature}
          recordingState={recordingState}
        />

        <RecordingReadout
          recording={recording}
          transport={transport}
          ppq={ppq}
          bpm={transport?.bpm ?? 120}
        />

        <TempoControl
          bpm={transport?.bpm ?? 120}
          locked={tempoLocked}
          disabled={transportDisabled}
          onCommit={(bpm) => onUpdateTransport({ bpm })}
          onTap={() => onUpdateTransport({ tapTempo: true })}
        />

        <TimeSignatureControl
          numerator={timeSignature.numerator}
          denominator={timeSignature.denominator}
          disabled={transportDisabled}
          onChange={(numerator, denominator) => {
            void onUpdateTransport({
              timeSignature: { numerator, denominator },
            });
          }}
        />

        <TransportOptions
          metronome={transport?.metronome === true}
          countInBars={transport?.countInBars ?? 0}
          disabled={transportDisabled}
          onToggleMetronome={() => {
            if (transport === null) return;

            void onUpdateTransport({ metronome: !transport.metronome });
          }}
          onCountInChange={(bars) => {
            void onUpdateTransport({ countInBars: bars });
          }}
        />

        <div
          className="arrangement-history"
          role="group"
          aria-label="Arrangement history"
        >
          <button
            type="button"
            className="transport-button transport-button--small"
            data-testid="arrangement-undo"
            aria-label="Undo arrangement edit"
            title="Undo arrangement edit (Ctrl/Cmd+Z)"
            disabled={historyDisabled || !canUndo}
            onClick={onUndo}
          >
            ↶
          </button>
          <button
            type="button"
            className="transport-button transport-button--small"
            data-testid="arrangement-redo"
            aria-label="Redo arrangement edit"
            title="Redo arrangement edit (Ctrl/Cmd+Y)"
            disabled={historyDisabled || !canRedo}
            onClick={onRedo}
          >
            ↷
          </button>
        </div>
      </div>

      <TransportViewControls
        viewport={viewport}
        ppq={ppq}
        timeSignature={timeSignature}
        snapEnabled={snapEnabled}
        snapTicks={snapTicks}
        followEnabled={followEnabled}
        shortcutsOpen={shortcutsOpen}
        onSetSnapEnabled={onSetSnapEnabled}
        onSetFollowEnabled={onSetFollowEnabled}
        onSetSnapTicks={(ticks) => {
          void onSetSnapTicks(ticks);
        }}
        onToggleShortcuts={onToggleShortcuts}
      />

      <ShortcutsHelp open={shortcutsOpen} onClose={onToggleShortcuts} />
    </div>
  );
}
