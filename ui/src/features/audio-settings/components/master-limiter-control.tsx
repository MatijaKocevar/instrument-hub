import { useEffect, useState, type ReactElement } from "react";

const DEFAULT_THRESHOLD_DB = -0.3;
const MIN_THRESHOLD_DB = -24;
const MAX_THRESHOLD_DB = 0;

interface MasterLimiterControlProps {
  readonly thresholdDb: number;
  readonly onCommit?: (value: number) => Promise<boolean>;
}

export function MasterLimiterControl({
  thresholdDb,
  onCommit,
}: MasterLimiterControlProps): ReactElement {
  const [draft, setDraft] = useState(thresholdDb.toFixed(1));

  useEffect(() => {
    setDraft(thresholdDb.toFixed(1));
  }, [thresholdDb]);

  const disabled = onCommit === undefined;
  const commit = async (value: number): Promise<void> => {
    if (disabled) return;

    const ok = await onCommit(value);

    if (!ok) setDraft(thresholdDb.toFixed(1));
  };
  const commitDraft = (): void => {
    const text = draft.trim();
    const parsed = Number(text);

    if (text.length === 0 || !Number.isFinite(parsed)) {
      setDraft(thresholdDb.toFixed(1));
      return;
    }

    void commit(parsed);
  };

  return (
    <div
      className="flex flex-col gap-[var(--ih-space-2)] audio-settings__limiter"
      data-testid="master-limiter-control"
      data-threshold-db={thresholdDb.toFixed(2)}
    >
      <div className="flex flex-wrap items-end justify-between gap-[var(--ih-space-2)]">
        <label
          className="flex flex-[1_1_16rem] flex-col gap-[var(--ih-space-1)] text-[var(--ih-muted)] text-[12px] audio-settings__limiter-field"
          htmlFor="master-limiter-threshold"
        >
          <span>Limiter ceiling (dBFS)</span>
          <input
            id="master-limiter-threshold"
            className="w-[100%] [accent-color:var(--ih-accent)] [touch-action:manipulation] audio-settings__limiter-slider"
            type="range"
            min={MIN_THRESHOLD_DB}
            max={MAX_THRESHOLD_DB}
            step={0.1}
            value={thresholdDb}
            disabled={disabled}
            data-testid="master-limiter-threshold"
            data-value={thresholdDb.toFixed(2)}
            onChange={(event) => {
              const value = Number(event.currentTarget.value);

              setDraft(value.toFixed(1));
              void commit(value);
            }}
          />
        </label>

        <div className="flex items-center gap-[var(--ih-space-1)] audio-settings__limiter-number">
          <input
            className="w-[5.5rem] min-h-[40px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] p-[0_8px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] [font-family:var(--ih-mono)] text-[13px] [font-variant-numeric:tabular-nums] text-right [&:focus-visible]:[border-color:var(--ih-accent)] audio-settings__limiter-input"
            type="number"
            min={MIN_THRESHOLD_DB}
            max={MAX_THRESHOLD_DB}
            step={0.1}
            value={draft}
            disabled={disabled}
            aria-label="Master limiter ceiling in dBFS"
            data-testid="master-limiter-threshold-input"
            onChange={(event) => {
              setDraft(event.currentTarget.value);
            }}
            onBlur={commitDraft}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitDraft();
              }
            }}
          />
          <output
            className="text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[13px] [font-variant-numeric:tabular-nums] whitespace-nowrap audio-settings__limiter-readout"
            data-testid="master-limiter-value"
          >
            {thresholdDb.toFixed(1)} dBFS
          </output>
          <button
            className="min-h-[40px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] p-[0_10px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[12px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed audio-settings__limiter-reset"
            type="button"
            disabled={disabled}
            data-testid="master-limiter-reset"
            onClick={() => {
              void commit(DEFAULT_THRESHOLD_DB);
            }}
          >
            Reset
          </button>
        </div>
      </div>

      <p className="m-[0] text-[var(--ih-muted)] text-[12px] leading-[1.45] audio-settings__limiter-note">
        Brickwall ceiling applied at the end of the master bus after the master
        fader. Default -0.3 dBFS.
      </p>
    </div>
  );
}
