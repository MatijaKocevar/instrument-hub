import type { ReactElement } from "react";

import { clampPan, formatPan } from "./format";
import { MasterFxToggle, type MasterFxEntry } from "./MasterFxToggle";
import { MasterVolumeFader } from "./MasterVolumeFader";
import "./masterTrack.css";

export interface MasterTrackProps {
  readonly gain: number;
  readonly balance: number;
  readonly fx: readonly MasterFxEntry[];
  readonly selected?: boolean;
  readonly onSetGain: ((gain: number) => void) | undefined;
  readonly onSetBalance: ((balance: number) => void) | undefined;
  readonly onToggleFx: ((index: number, bypassed: boolean) => void) | undefined;
  readonly onOpen: (() => void) | undefined;
}

export function MasterTrack({
  gain,
  balance: rawBalance,
  fx,
  selected = false,
  onSetGain,
  onSetBalance,
  onToggleFx,
  onOpen,
}: MasterTrackProps): ReactElement {
  const balance = clampPan(rawBalance);
  const balanceLabel = formatPan(balance);
  const fxAt = (hot: number): MasterFxEntry | undefined =>
    fx.find((entry) => entry.index === hot);

  return (
    <section
      className={`track-grid__column master-track${selected ? " track-grid__column--selected" : ""}`}
      aria-label="Master track"
      data-testid="master-track"
      data-gain={gain.toFixed(6)}
      data-selected={selected ? "true" : "false"}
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
            className={`track-grid__selector-state${selected ? " track-grid__selector-state--selected" : ""}`}
            data-testid="master-state"
            data-selected={selected ? "true" : "false"}
          >
            {selected ? "Selected" : "Ready"}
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

      <div
        className="track-grid__channel master-track__channel"
        role="group"
        aria-label="Master balance"
        data-testid="master-channel"
        data-balance={balance.toFixed(2)}
      >
        <div className="track-grid__channel-head">
          <span className="track-grid__channel-label">Bal</span>
          <output
            className="track-grid__channel-value"
            data-testid="master-balance-value"
          >
            {balanceLabel}
          </output>
        </div>
        <input
          className="track-grid__pan"
          type="range"
          min={-1}
          max={1}
          step={0.01}
          value={balance}
          title={`Master balance ${balanceLabel}`}
          aria-label="Master balance"
          aria-valuetext={balanceLabel}
          data-testid="master-balance-slider"
          data-balance={balance.toFixed(2)}
          disabled={onSetBalance === undefined}
          onChange={(event) => {
            onSetBalance?.(Number(event.currentTarget.value));
          }}
        />
      </div>

      <MasterVolumeFader gain={gain} onSetGain={onSetGain} />
    </section>
  );
}
