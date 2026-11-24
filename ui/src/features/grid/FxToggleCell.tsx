import type { ReactElement } from "react";

export interface FxToggleCellProps {
  readonly hot: number;
  readonly trackIndex?: number;
  readonly name: string;
  readonly assigned: boolean;
  readonly bypassed: boolean;
  readonly inactive: boolean;
  readonly disabled: boolean;
  readonly label: string;
  readonly inactiveLabel: string;
  readonly inactiveHint: string;
  readonly unassignedHint: string;
  readonly testIdPrefix: string;
  readonly onPress: (() => void) | undefined;
}

export function FxToggleCell({
  hot,
  trackIndex,
  name,
  assigned,
  bypassed,
  inactive,
  disabled,
  label,
  inactiveLabel,
  inactiveHint,
  unassignedHint,
  testIdPrefix,
  onPress,
}: FxToggleCellProps): ReactElement {
  const enabled = assigned && !inactive && !bypassed;
  const display = inactive ? inactiveLabel : assigned ? name : "Unassigned";

  return (
    <div
      className={`grid__cell track-grid__cell track-grid__cell--fx track-grid__fx-toggle${inactive ? " track-grid__cell--inactive" : ""}${assigned ? " track-grid__cell--assigned" : " track-grid__fx-toggle--unassigned"}${enabled ? " track-grid__cell--enabled" : ""}${assigned && !enabled ? " track-grid__fx-toggle--bypassed" : ""}`}
      role="gridcell"
      data-testid={`${testIdPrefix}-cell`}
      data-track-index={trackIndex}
      data-row={hot === 0 ? 6 : 5}
      data-role="fx"
      data-hot={hot}
      data-assigned={assigned ? "true" : "false"}
      data-bypassed={bypassed ? "true" : "false"}
      data-name={name}
    >
      <button
        className="grid__cell-main track-grid__fx-button"
        type="button"
        data-testid={`${testIdPrefix}-hot-fx`}
        data-track-index={trackIndex}
        data-hot={hot}
        data-assigned={assigned ? "true" : "false"}
        data-bypassed={bypassed ? "true" : "false"}
        aria-pressed={enabled}
        aria-label={`${label}: ${display}`}
        disabled={disabled}
        onClick={onPress}
      >
        <span className="track-grid__fx-head">
          <span className="grid__cell-slot">FX {String(hot + 1)}</span>
          <span
            className={`track-grid__switch${enabled ? " track-grid__switch--on" : ""}${assigned ? "" : " track-grid__switch--empty"}${assigned && !enabled ? " track-grid__switch--bypass" : ""}`}
            data-testid={`${testIdPrefix}-fx-switch`}
            data-on={enabled ? "true" : "false"}
            data-assigned={assigned ? "true" : "false"}
            aria-hidden="true"
          >
            <span className="track-grid__switch-thumb" />
          </span>
        </span>
        <span className="grid__cell-name">{display}</span>
        <span
          className="track-grid__sub track-grid__fx-state"
          data-testid={`${testIdPrefix}-fx-state`}
          data-state={
            inactive
              ? "inactive"
              : assigned
                ? enabled
                  ? "on"
                  : "bypass"
                : "unassigned"
          }
        >
          {inactive
            ? inactiveHint
            : assigned
              ? enabled
                ? "On"
                : "Bypassed"
              : unassignedHint}
        </span>
      </button>
    </div>
  );
}
