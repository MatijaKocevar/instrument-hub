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
  const [topbarSlot, setTopbarSlot] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    setTopbarSlot(document.querySelector<HTMLElement>('[data-testid="app-topbar-slot"]'));
  }, []);

  const mainControls = (
      <div className="flex flex-none flex-nowrap items-center gap-[5px] min-w-[0] arrangement-transport-bar__main">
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
          className="inline-flex items-center gap-[3px] min-w-[0] p-[2px_4px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] arrangement-history"
          role="group"
          aria-label="Arrangement history"
        >
          <button
            type="button"
            className="inline-flex items-center justify-center gap-[4px] min-w-[30px] min-h-[28px] p-[2px_7px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.38] [&:disabled]:cursor-default transport-button min-w-[24px] min-h-[26px] p-[1px_5px] text-[13px] transport-button--small"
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
            className="inline-flex items-center justify-center gap-[4px] min-w-[30px] min-h-[28px] p-[2px_7px] [border:1px_solid_transparent] rounded-[4px] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[12px] font-semibold leading-[1] cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.38] [&:disabled]:cursor-default transport-button min-w-[24px] min-h-[26px] p-[1px_5px] text-[13px] transport-button--small"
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
  );

  const controls = (
    <div
      className="flex w-full min-w-0 flex-nowrap items-center gap-[6px] arrangement-transport-bar"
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
        <div className="sticky top-[0] z-[20] flex-none p-[6px_8px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)]">
          {controls}
        </div>
      )}

      <ShortcutsHelp open={shortcutsOpen} onClose={onToggleShortcuts} />
    </>
  );
}
