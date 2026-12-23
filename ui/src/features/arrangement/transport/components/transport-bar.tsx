import { useLayoutEffect, useState, type ReactElement } from "react";
import { createPortal } from "react-dom";

import type {
  ControlRecordingState,
  ControlTransport,
  ControlTransportPatch,
} from "../../../../api/client";
import type { ArrangementEngineSummary } from "../../types/arrangement-types";
import { recordingPhaseOf } from "../../utils/recording-model";
import type { TimeSignature } from "../../utils/timeline-model";
import type { TimelineViewportModel } from "../../hooks/use-timeline-viewport";
import { PositionDisplay } from "./position-display";
import { ShortcutsHelp } from "./shortcuts-help";
import { TempoControl } from "./tempo-control";
import { TimeSignatureControl } from "./time-signature-control";
import { TransportButtons } from "./transport-buttons";
import { TransportOptions } from "./transport-options";
import { TransportViewControls } from "./transport-view-controls";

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
  readonly onRewind: () => void;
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
  onRewind,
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
  const [topbarSlot, setTopbarSlot] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    setTopbarSlot(
      document.querySelector<HTMLElement>('[data-testid="app-topbar-slot"]'),
    );
  }, []);

  const mainControls = (
    <div className="flex h-[24px] flex-none flex-nowrap items-center gap-[4px] min-w-[0] arrangement-transport-bar__main">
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
        onRewind={onRewind}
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
        className="inline-flex h-[22px] items-center gap-[1px] pl-[4px] ml-[2px] border-l border-[var(--ab-line)] arrangement-history"
        role="group"
        aria-label="Arrangement history"
      >
        <button
          type="button"
          className="inline-flex h-[22px] min-w-[22px] items-center justify-center border border-transparent bg-transparent p-[0_4px] text-[12px] leading-none text-[var(--ab-text)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] disabled:cursor-default disabled:opacity-35 transport-button transport-button--small"
          data-testid="arrangement-undo"
          aria-label="Undo arrangement edit"
          title="Undo arrangement edit (Ctrl/Cmd+Z)"
          data-help="Undo the last arrangement edit."
          disabled={historyDisabled || !canUndo}
          onClick={onUndo}
        >
          ↶
        </button>
        <button
          type="button"
          className="inline-flex h-[22px] min-w-[22px] items-center justify-center border border-transparent bg-transparent p-[0_4px] text-[12px] leading-none text-[var(--ab-text)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] disabled:cursor-default disabled:opacity-35 transport-button transport-button--small"
          data-testid="arrangement-redo"
          aria-label="Redo arrangement edit"
          title="Redo arrangement edit (Ctrl/Cmd+Y)"
          data-help="Redo the last undone arrangement edit."
          disabled={historyDisabled || !canRedo}
          onClick={onRedo}
        >
          ↷
        </button>
      </div>
    </div>
  );

  const controls = (
    <div
      className="flex h-[24px] w-full min-w-0 flex-nowrap items-center gap-[4px] arrangement-transport-bar"
      data-testid="arrangement-transport-bar"
      data-playing={playing ? "true" : "false"}
      data-recording={recordingActive ? "true" : "false"}
      data-tempo-locked={tempoLocked ? "true" : "false"}
      data-offline={offline ? "true" : "false"}
    >
      {mainControls}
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
    </div>
  );

  return (
    <>
      {topbarSlot !== null ? (
        createPortal(controls, topbarSlot)
      ) : (
        <div className="sticky top-[0] z-[20] flex-none border-b border-[var(--ab-line)] bg-[var(--ab-deep)] px-[4px] py-[2px]">
          {controls}
        </div>
      )}

      <ShortcutsHelp open={shortcutsOpen} onClose={onToggleShortcuts} />
    </>
  );
}
