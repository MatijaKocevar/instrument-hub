import type { ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
  ControlFxMeterState,
  ControlFxTunerState,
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
}

export function InsertRow({
  slot,
  insert,
  index,
  count,
  onRemoveInsert,
  onToggleBypass,
  onMoveInsert,
  onUpdateInsert,
  onReadTuner,
  onReadMeter,
  active = false,
}: InsertRowProps): ReactElement {
  const tuner = insert.type === "tuner";

  return (
    <li
      className={`flex flex-none w-[264px] h-full min-h-0 flex-col [border:1px_solid_var(--ab-line)] [background:var(--ih-panel-raised)] max-[720px]:basis-[240px] max-[720px]:w-[240px] [.stage\_\_instrument_&]:min-h-[150px] max-[900px]:[.stage\_\_instrument_&]:min-h-[172px] instrument__insert${insert.bypassed && !tuner ? " opacity-[0.62] instrument__insert--bypassed" : ""}`}
      data-testid="fx-insert"
      data-index={index}
      data-type={insert.type}
      data-kind={insert.kind}
      data-name={insert.name}
      data-bypassed={insert.bypassed ? "true" : "false"}
      data-wet={insert.wet.toFixed(2)}
      data-latency-samples={insert.latencySamples}
    >
      <div className="flex h-[22px] flex-none items-center gap-[3px] min-w-[0] px-[5px] [border-bottom:1px_solid_var(--ab-line)] [background:var(--ab-stage)] instrument__insert-head">
        <span className="flex-none [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] text-[var(--ab-dim)] text-[9px] instrument__insert-index">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="min-w-[0] overflow-hidden text-[var(--ab-text-bright)] text-[11px] font-bold leading-none text-ellipsis whitespace-nowrap instrument__insert-type">
          {insertLabel(insert.type)}
        </span>
        <div className="ml-[auto] flex flex-none items-center gap-[2px]">
          {tuner ? (
            <span className="flex-none px-[3px] text-[var(--ab-green)] text-[9px] font-bold uppercase tracking-[0.03em] whitespace-nowrap instrument__insert-state">
              Always on
            </span>
          ) : null}
          <button
            className="inline-flex h-[18px] w-[18px] flex-none items-center justify-center p-[0] [border:1px_solid_transparent] [background:transparent] text-[var(--ab-muted)] [font:inherit] text-[10px] leading-none cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ab-line)] [&:hover:not(:disabled)]:[background:var(--ab-hover)] [&:hover:not(:disabled)]:text-[var(--ab-text-bright)] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed instrument__icon-button"
            type="button"
            title={`Move ${insert.name} left`}
            aria-label={`Move ${insert.name} left`}
            data-testid="fx-move-up"
            data-help={`Move ${insert.name} earlier in the chain.`}
            disabled={index === 0}
            onClick={() => {
              onMoveInsert?.(slot, index, index - 1);
            }}
          >
            ←
          </button>
          <button
            className="inline-flex h-[18px] w-[18px] flex-none items-center justify-center p-[0] [border:1px_solid_transparent] [background:transparent] text-[var(--ab-muted)] [font:inherit] text-[10px] leading-none cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ab-line)] [&:hover:not(:disabled)]:[background:var(--ab-hover)] [&:hover:not(:disabled)]:text-[var(--ab-text-bright)] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed instrument__icon-button"
            type="button"
            title={`Move ${insert.name} right`}
            aria-label={`Move ${insert.name} right`}
            data-testid="fx-move-down"
            data-help={`Move ${insert.name} later in the chain.`}
            disabled={index === count - 1}
            onClick={() => {
              onMoveInsert?.(slot, index, index + 1);
            }}
          >
            →
          </button>
          {tuner ? null : (
            <button
              className={`inline-flex h-[18px] min-w-[22px] flex-none items-center justify-center px-[4px] [border:1px_solid_var(--ab-line)] [font:inherit] text-[9px] font-bold uppercase leading-none cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[background:var(--ab-hover)] [&:hover:not(:disabled)]:text-[var(--ab-text-bright)] instrument__toggle instrument__toggle--small${insert.bypassed ? " [background:var(--ab-stage)] text-[var(--ab-muted)]" : " [border-color:var(--ab-orange)] [background:var(--ab-orange)] text-[var(--ab-on-accent)] [&:hover:not(:disabled)]:[border-color:var(--ab-orange-bright)] [&:hover:not(:disabled)]:[background:var(--ab-orange-bright)] [&:hover:not(:disabled)]:text-[var(--ab-on-accent)] instrument__toggle--on"}`}
              type="button"
              aria-pressed={!insert.bypassed}
              title={
                insert.bypassed
                  ? `Enable ${insert.name}`
                  : `Bypass ${insert.name}`
              }
              data-testid="fx-bypass"
              data-help={
                insert.bypassed
                  ? `Enable ${insert.name} in the chain.`
                  : `Bypass ${insert.name} without removing it.`
              }
              onClick={() => {
                onToggleBypass?.(slot, index, !insert.bypassed);
              }}
            >
              {insert.bypassed ? "Off" : "On"}
            </button>
          )}
          <button
            className="inline-flex h-[18px] w-[18px] flex-none items-center justify-center p-[0] [border:1px_solid_transparent] [background:transparent] text-[var(--ab-red)] [font:inherit] text-[10px] leading-none cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ab-line)] [&:hover:not(:disabled)]:[background:var(--ab-hover)] [&:hover:not(:disabled)]:text-[var(--ab-text-bright)] instrument__icon-button instrument__icon-button--remove"
            type="button"
            title={`Remove ${insert.name}`}
            aria-label={`Remove ${insert.name}`}
            data-testid="fx-remove"
            data-help={`Remove ${insert.name} from the chain.`}
            onClick={() => {
              onRemoveInsert?.(slot, index);
            }}
          >
            ×
          </button>
        </div>
      </div>

      <div className="flex flex-none items-center gap-[4px] min-w-[0] px-[6px] pt-[2px] instrument__insert-meta">
        <span
          className="min-w-[0] flex-auto overflow-hidden text-[var(--ab-text)] text-[10px] text-ellipsis whitespace-nowrap instrument__insert-name"
          data-testid="fx-insert-name"
        >
          {insert.name}
        </span>
        <span
          className="flex-none text-[var(--ab-muted)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] instrument__insert-wet"
          data-testid="fx-wet"
        >
          {tuner ? "pass-through" : `${String(wetPercent(insert.wet))}% wet`}
        </span>
        <span className="flex-none text-[var(--ab-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] instrument__insert-latency">
          {String(insert.bypassed && !tuner ? 0 : insert.latencySamples)} smp
        </span>
      </div>

      <div className="flex min-h-[0] flex-auto flex-col gap-[2px] overflow-y-auto px-[6px] pb-[4px] pt-[1px] instrument__insert-body">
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
      </div>
    </li>
  );
}
