import type { ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
  ControlFxMeterState,
  ControlFxTunerState,
  ControlTrack,
} from "../../../api/client";
import { ChorusControls } from "./chorus-controls";
import { DeEsserControls } from "./deesser-controls";
import { DriveControls } from "./drive-controls";
import { GateControls } from "./gate-controls";
import { LimiterControls } from "./limiter-controls";
import { wetPercent } from "../utils/format";
import { insertLabel } from "../utils/inserts";
import { TunerPanel } from "./tuner-panel";

interface InsertRowProps {
  readonly slot: number;
  readonly insert: ControlFxInsert;
  readonly index: number;
  readonly count: number;
  readonly track?: ControlTrack | null;
  readonly onRemoveInsert?: (slot: number, index: number) => void;
  readonly onToggleBypass?: (
    slot: number,
    index: number,
    bypassed: boolean,
  ) => void;
  readonly onMoveInsert?: (slot: number, from: number, to: number) => void;
  readonly onUpdateInsert?: (
    slot: number,
    index: number,
    update: ControlFxInsertUpdate,
  ) => void;
  readonly onReadTuner?: (
    slot: number,
    index: number,
  ) => Promise<ControlFxTunerState>;
  readonly onReadMeter?: (
    slot: number,
    index: number,
  ) => Promise<ControlFxMeterState>;
  readonly active?: boolean;
  readonly onAssignHotFx?: (
    trackIndex: number,
    hot: number,
    insertId: string | null,
  ) => void;
}

export function InsertRow({
  slot,
  insert,
  index,
  count,
  track = null,
  onRemoveInsert,
  onToggleBypass,
  onMoveInsert,
  onUpdateInsert,
  onReadTuner,
  onReadMeter,
  active = false,
  onAssignHotFx,
}: InsertRowProps): ReactElement {
  const tuner = insert.type === "tuner";
  const hotFor = (hot: number) =>
    track?.hotFx.find((candidate) => candidate.index === hot) ?? null;

  return (
    <li
      className={`flex flex-[0_0_264px] w-[264px] min-h-[172px] flex-col gap-[var(--ih-space-1)] p-[10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] shadow-[var(--ih-shadow)] max-[720px]:basis-[240px] max-[720px]:w-[240px] [.stage\\_\\_instrument_&]:min-h-[150px] max-[900px]:[.stage\\_\\_instrument_&]:min-h-[172px] instrument__insert${insert.bypassed && !tuner ? " opacity-[0.62] instrument__insert--bypassed" : ""}`}
      data-testid="fx-insert"
      data-index={index}
      data-type={insert.type}
      data-kind={insert.kind}
      data-name={insert.name}
      data-bypassed={insert.bypassed ? "true" : "false"}
      data-wet={insert.wet.toFixed(2)}
      data-latency-samples={insert.latencySamples}
    >
      <div className="flex items-center gap-[var(--ih-space-1)] min-w-[0] instrument__insert-head">
        <span className="[font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] text-[var(--ih-muted)] text-[12px] instrument__insert-index">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="overflow-hidden text-[var(--ih-text-bright)] text-[14px] font-semibold text-ellipsis whitespace-nowrap instrument__insert-type">
          {insertLabel(insert.type)}
        </span>
        <span
          className={`ml-[auto] p-[1px_5px] [border:1px_solid_var(--ih-success)] rounded-[var(--ih-radius-sm)] text-[var(--ih-success)] text-[11px] font-bold tracking-[0.04em] uppercase whitespace-nowrap instrument__insert-state${insert.bypassed && !tuner ? " [border-color:var(--ih-warning)] text-[var(--ih-warning)] instrument__insert-state--bypassed" : ""}`}
        >
          {tuner ? "Always on" : insert.bypassed ? "Bypassed" : "Active"}
        </span>
      </div>

      <span
        className="overflow-hidden text-[var(--ih-text)] text-[15px] text-ellipsis whitespace-nowrap instrument__insert-name"
        data-testid="fx-insert-name"
      >
        {insert.name}
      </span>

      <div className="flex flex-wrap gap-[var(--ih-space-1)_var(--ih-space-2)] instrument__insert-meta">
        <span
          className="text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[12px] [font-variant-numeric:tabular-nums] instrument__insert-wet"
          data-testid="fx-wet"
        >
          {tuner ? "pass-through" : `${String(wetPercent(insert.wet))}% wet`}
        </span>
        <span className="text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[12px] [font-variant-numeric:tabular-nums] instrument__insert-latency">
          {String(insert.bypassed && !tuner ? 0 : insert.latencySamples)} smp
        </span>
      </div>

      {tuner ? (
        <TunerPanel
          slot={slot}
          index={index}
          active={active}
          {...(onReadTuner !== undefined
            ? {
                read: (slot: number, row: number) => onReadTuner(slot, row),
              }
            : {})}
        />
      ) : insert.type === "drive" ? (
        <DriveControls
          insert={insert}
          {...(onUpdateInsert !== undefined
            ? {
                onUpdate: (update: ControlFxInsertUpdate) => {
                  onUpdateInsert(slot, index, update);
                },
              }
            : {})}
        />
      ) : insert.type === "limiter" ? (
        <LimiterControls
          slot={slot}
          index={index}
          insert={insert}
          active={active}
          {...(onReadMeter !== undefined
            ? {
                read: (meterSlot: number, meterIndex: number) =>
                  onReadMeter(meterSlot, meterIndex),
              }
            : {})}
          {...(onUpdateInsert !== undefined
            ? {
                onUpdate: (update: ControlFxInsertUpdate) => {
                  onUpdateInsert(slot, index, update);
                },
              }
            : {})}
        />
      ) : insert.type === "gate" ? (
        <GateControls
          slot={slot}
          index={index}
          insert={insert}
          active={active}
          {...(onReadMeter !== undefined
            ? {
                read: (meterSlot: number, meterIndex: number) =>
                  onReadMeter(meterSlot, meterIndex),
              }
            : {})}
          {...(onUpdateInsert !== undefined
            ? {
                onUpdate: (update: ControlFxInsertUpdate) => {
                  onUpdateInsert(slot, index, update);
                },
              }
            : {})}
        />
      ) : insert.type === "deesser" ? (
        <DeEsserControls
          slot={slot}
          index={index}
          insert={insert}
          active={active}
          {...(onReadMeter !== undefined
            ? {
                read: (meterSlot: number, meterIndex: number) =>
                  onReadMeter(meterSlot, meterIndex),
              }
            : {})}
          {...(onUpdateInsert !== undefined
            ? {
                onUpdate: (update: ControlFxInsertUpdate) => {
                  onUpdateInsert(slot, index, update);
                },
              }
            : {})}
        />
      ) : insert.type === "chorus" ? (
        <ChorusControls
          insert={insert}
          {...(onUpdateInsert !== undefined
            ? {
                onUpdate: (update: ControlFxInsertUpdate) => {
                  onUpdateInsert(slot, index, update);
                },
              }
            : {})}
        />
      ) : null}

      <div className="flex flex-wrap items-center gap-[3px] mt-[auto] pt-[var(--ih-space-1)] [border-top:1px_solid_var(--ih-border)] instrument__insert-actions">
        {track === null || tuner
          ? null
          : [0, 1].map((hot) => {
              const assigned = hotFor(hot)?.id === insert.id;

              return (
                <button
                  key={`hot-${String(hot)}`}
                  className={`min-h-[36px] min-w-[38px] p-[2px_5px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel-raised)] text-[var(--ih-muted)] [font:inherit] [font-family:var(--ih-mono)] text-[11px] font-bold cursor-pointer [touch-action:manipulation] [&:hover]:[border-color:var(--ih-accent)] [&:hover]:text-[var(--ih-accent-bright)] instrument__hot-button${assigned ? " [border-color:var(--ih-accent)] [background:var(--ih-accent)] text-[var(--ih-on-accent)] [&:hover]:[border-color:var(--ih-accent-bright)] [&:hover]:text-[var(--ih-on-accent)] instrument__hot-button--on" : ""}`}
                  type="button"
                  title={
                    assigned
                      ? `Clear hot FX ${String(hot + 1)} from ${insert.name}`
                      : `Mark ${insert.name} as hot FX ${String(hot + 1)}`
                  }
                  aria-label={
                    assigned
                      ? `Clear hot FX ${String(hot + 1)}`
                      : `Mark hot FX ${String(hot + 1)}`
                  }
                  aria-pressed={assigned}
                  data-testid={`fx-hot-${String(hot + 1)}`}
                  data-hot={hot}
                  data-assigned={assigned ? "true" : "false"}
                  onClick={() => {
                    onAssignHotFx?.(
                      track.index,
                      hot,
                      assigned ? null : insert.id,
                    );
                  }}
                >
                  H{String(hot + 1)}
                </button>
              );
            })}
        <button
          className="min-h-[44px] min-w-[44px] p-[4px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed [.instrument\_\_insert-actions_&]:min-h-[34px] [.instrument\_\_insert-actions_&]:min-w-[34px] [.instrument\_\_insert-actions_&]:p-[0] instrument__icon-button"
          type="button"
          title={`Move ${insert.name} left`}
          aria-label={`Move ${insert.name} left`}
          data-testid="fx-move-up"
          disabled={index === 0}
          onClick={() => {
            onMoveInsert?.(slot, index, index - 1);
          }}
        >
          ←
        </button>
        <button
          className="min-h-[44px] min-w-[44px] p-[4px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed [.instrument\_\_insert-actions_&]:min-h-[34px] [.instrument\_\_insert-actions_&]:min-w-[34px] [.instrument\_\_insert-actions_&]:p-[0] instrument__icon-button"
          type="button"
          title={`Move ${insert.name} right`}
          aria-label={`Move ${insert.name} right`}
          data-testid="fx-move-down"
          disabled={index === count - 1}
          onClick={() => {
            onMoveInsert?.(slot, index, index + 1);
          }}
        >
          →
        </button>
        {tuner ? null : (
          <button
            className={`min-h-[44px] min-w-[44px] p-[4px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] instrument__toggle min-h-[36px] min-w-[40px] p-[2px_6px] text-[12px] [.instrument\\_\\_insert-actions_&]:min-w-[38px] instrument__toggle--small${insert.bypassed ? "" : " [border-color:var(--ih-accent)] [background:var(--ih-accent)] text-[var(--ih-on-accent)] [&:hover:not(:disabled)]:[border-color:var(--ih-accent-bright)] [&:hover:not(:disabled)]:[background:var(--ih-accent-bright)] [&:hover:not(:disabled)]:text-[var(--ih-on-accent)] instrument__toggle--on"}`}
            type="button"
            aria-pressed={!insert.bypassed}
            title={
              insert.bypassed
                ? `Enable ${insert.name}`
                : `Bypass ${insert.name}`
            }
            data-testid="fx-bypass"
            onClick={() => {
              onToggleBypass?.(slot, index, !insert.bypassed);
            }}
          >
            {insert.bypassed ? "Off" : "On"}
          </button>
        )}
        <button
          className="min-h-[44px] min-w-[44px] p-[4px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed [.instrument\_\_insert-actions_&]:min-h-[34px] [.instrument\_\_insert-actions_&]:min-w-[34px] [.instrument\_\_insert-actions_&]:p-[0] instrument__icon-button text-[var(--ih-danger)] instrument__icon-button--remove"
          type="button"
          title={`Remove ${insert.name}`}
          aria-label={`Remove ${insert.name}`}
          data-testid="fx-remove"
          onClick={() => {
            onRemoveInsert?.(slot, index);
          }}
        >
          ×
        </button>
      </div>
    </li>
  );
}
