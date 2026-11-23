import type { ReactElement } from "react";

import { MasterVolumeFader, TrackMeterProvider } from "../grid";
import { clampPan, formatPan } from "./format";
import "../grid/trackGrid.css";
import "./masterPage.css";

export interface MasterInstrumentStripProps {
  readonly gain: number;
  readonly balance: number;
  readonly metersUrl: string;
  readonly onSetGain: ((gain: number) => void) | undefined;
  readonly onSetBalance: ((balance: number) => void) | undefined;
}

export function MasterInstrumentStrip({
  gain,
  balance: rawBalance,
  metersUrl,
  onSetGain,
  onSetBalance,
}: MasterInstrumentStripProps): ReactElement {
  const balance = clampPan(rawBalance);

  const column = (
    <section
      className="track-grid__column master-strip__column"
      data-testid="master-strip-column"
    >
      <div className="master-strip__head">
        <span className="master-strip__state">Main out</span>
      </div>

      <div
        className="instrument__live-channel master-strip__balance"
        role="group"
        aria-label="Master balance"
        data-testid="master-balance"
        data-balance={balance.toFixed(2)}
      >
        <div className="instrument__live-channel-head">
          <span className="instrument__live-label">Balance</span>
          <output
            className="instrument__live-value"
            data-testid="master-balance-value"
          >
            {formatPan(balance)}
          </output>
        </div>

        <input
          id="master-balance"
          className="instrument__live-fader"
          type="range"
          min={-1}
          max={1}
          step={0.01}
          value={balance}
          aria-label="Master balance"
          aria-valuetext={formatPan(balance)}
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

  return (
    <aside
      className="instrument__strip"
      aria-label="Master output"
      data-testid="master-strip"
    >
      <div className="instrument__strip-head">
        <span className="instrument__strip-title">Master</span>
        <span className="instrument__strip-slot">M</span>
      </div>

      <div className="instrument__strip-body">
        {metersUrl.length > 0 ? (
          <TrackMeterProvider url={metersUrl}>{column}</TrackMeterProvider>
        ) : (
          column
        )}
      </div>
    </aside>
  );
}
