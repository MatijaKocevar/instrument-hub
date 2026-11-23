import type { ReactElement } from "react";

import { MasterFxToggle, type MasterFxEntry } from "./MasterFxToggle";
import { MasterVolumeFader } from "./MasterVolumeFader";
import "./masterTrack.css";

export interface MasterTrackProps {
  readonly gain: number;
  readonly fx: readonly MasterFxEntry[];
  readonly onSetGain: ((gain: number) => void) | undefined;
  readonly onToggleFx: ((index: number, bypassed: boolean) => void) | undefined;
  readonly onOpen: (() => void) | undefined;
}

export function MasterTrack({
  gain,
  fx,
  onSetGain,
  onToggleFx,
  onOpen,
}: MasterTrackProps): ReactElement {
  const fxAt = (hot: number): MasterFxEntry | undefined =>
    fx.find((entry) => entry.index === hot);

  return (
    <section
      className="track-grid__column master-track"
      aria-label="Master track"
      data-testid="master-track"
      data-gain={gain.toFixed(6)}
    >
      <div
        className="grid__cell track-grid__cell track-grid__cell--track master-track__head"
        role="gridcell"
        data-testid="master-head"
        data-row={7}
        data-role="track"
      >
        <span className="track-grid__selector-top">
          <span
            className="track-grid__status"
            data-testid="master-status"
            data-status="ok"
            role="img"
            aria-label="Master status: ready"
            title="Ready"
          />
          <span className="grid__cell-slot">M</span>
          <span
            className="track-grid__selector-state"
            data-testid="master-state"
          >
            Ready
          </span>
        </span>

        <button
          className="grid__cell-main track-grid__selector-button master-track__select"
          type="button"
          data-testid="master-select"
          title="Master · open inserts"
          aria-label="Open master inserts"
          disabled={onOpen === undefined}
          onClick={onOpen}
        >
          <span className="grid__cell-name">Master</span>
          <span className="track-grid__sub">Main out</span>
        </button>
      </div>

      <MasterFxToggle
        hot={0}
        entry={fxAt(0)}
        onToggleBypass={onToggleFx}
        onOpen={onOpen}
      />

      <MasterFxToggle
        hot={1}
        entry={fxAt(1)}
        onToggleBypass={onToggleFx}
        onOpen={onOpen}
      />

      <MasterVolumeFader gain={gain} onSetGain={onSetGain} />
    </section>
  );
}
