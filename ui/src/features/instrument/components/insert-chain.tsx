import type { ReactElement, ReactNode } from "react";

import type {
  ControlFxChain,
  ControlFxInsertUpdate,
  ControlFxMeterState,
  ControlFxSpectrumState,
  ControlFxTunerState,
} from "../../../api/client";
import type { EffectDragPayload } from "../../grid";
import { EffectDropZone } from "./effect-drop-zone";
import { InsertChainSkeleton } from "./insert-chain-skeleton";
import { InsertRow } from "./insert-row";

interface InsertChainProps {
  readonly slot: number;
  readonly context?: "patch" | "master";
  readonly leading?: ReactNode;
  readonly chain?: ControlFxChain | null;
  readonly chainUnavailable?: boolean;
  readonly chainBusy?: boolean;
  readonly onDropEffect?: (payload: EffectDragPayload) => void;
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
  readonly onReadSpectrum?: (
    slot: number,
    index: number,
  ) => Promise<ControlFxSpectrumState>;
  readonly onReadMeter?: (
    slot: number,
    index: number,
  ) => Promise<ControlFxMeterState>;
  readonly active?: boolean;
  readonly onRetryChain?: (slot: number) => void;
}

export function InsertChain({
  slot,
  context = "patch",
  leading,
  chain,
  chainUnavailable = false,
  chainBusy,
  onDropEffect,
  onRemoveInsert,
  onToggleBypass,
  onMoveInsert,
  onUpdateInsert,
  onReadTuner,
  onReadSpectrum,
  onReadMeter,
  active = false,
  onRetryChain,
}: InsertChainProps): ReactElement {
  const inserts = chain?.inserts ?? [];
  const missing = chain === null || chain === undefined;
  const showSkeleton = missing && !chainUnavailable;

  return (
    <section
      className="flex flex-auto flex-col min-w-[0] min-h-[0] max-[900px]:flex-none [.stage\_\_instrument_&]:min-h-[0] instrument__chain"
      aria-label={context === "master" ? "Master chain" : "Insert chain"}
      aria-busy={chainBusy === true}
      data-testid="fx-chain"
      data-context={context}
      data-slot={slot}
      data-count={inserts.length}
      data-latency-samples={chain?.latencySamples ?? 0}
      data-latency-ms={(chain?.latencyMs ?? 0).toFixed(3)}
      data-busy={chainBusy === true ? "true" : "false"}
    >
      <div className="flex flex-auto items-stretch gap-[2px] min-w-[0] min-h-[0] overflow-x-auto [scrollbar-color:var(--ab-line-soft)_var(--ab-deep)] instrument__chain-row">
        {leading}

        {missing ? (
          showSkeleton ? (
            <InsertChainSkeleton />
          ) : (
            <div
              className="flex flex-none w-[264px] h-full min-h-0 items-center justify-between gap-[6px] p-[6px] [border:1px_solid_var(--ab-line)] [background:var(--ab-row)] text-[var(--ab-muted)] text-[10px] max-[720px]:basis-[240px] max-[720px]:w-[240px] instrument__unavailable"
              role="status"
            >
              <span>Insert chain unavailable.</span>
              {onRetryChain === undefined ? null : (
                <button
                  className="inline-flex h-[22px] flex-none items-center justify-center px-[6px] [border:1px_solid_var(--ab-line)] [background:var(--ab-stage)] text-[var(--ab-text)] [font:inherit] text-[10px] leading-none cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ab-line-soft)] [&:hover:not(:disabled)]:[background:var(--ab-hover)] instrument__button instrument__button--small"
                  type="button"
                  data-testid="fx-retry"
                  data-help="Retry loading the effect chain for this instrument."
                  title="Retry"
                  onClick={() => {
                    onRetryChain(slot);
                  }}
                >
                  Retry
                </button>
              )}
            </div>
          )
        ) : inserts.length === 0 ? (
          <p
            className="grid flex-none w-[264px] h-full min-h-0 m-[0] p-[6px] [place-items:center] [border:1px_dashed_var(--ab-line-soft)] [background:var(--ab-stage)] text-[var(--ab-muted)] text-[10px] leading-[1.3] text-center max-[720px]:basis-[240px] max-[720px]:w-[240px] instrument__empty"
            data-testid="fx-empty"
          >
            No effects yet. Drag one onto the track or into the drop area.
          </p>
        ) : (
          <ol
            className="flex flex-none gap-[2px] m-[0] p-[0] [list-style:none] instrument__inserts"
            data-testid="fx-inserts"
          >
            {inserts.map((insert, index) => (
              <InsertRow
                key={`${insert.id}-${String(index)}`}
                slot={slot}
                insert={insert}
                index={index}
                count={inserts.length}
                {...(onRemoveInsert !== undefined ? { onRemoveInsert } : {})}
                {...(onToggleBypass !== undefined ? { onToggleBypass } : {})}
                {...(onMoveInsert !== undefined ? { onMoveInsert } : {})}
                {...(onUpdateInsert !== undefined ? { onUpdateInsert } : {})}
                {...(onReadTuner !== undefined ? { onReadTuner } : {})}
                {...(onReadSpectrum !== undefined ? { onReadSpectrum } : {})}
                {...(onReadMeter !== undefined ? { onReadMeter } : {})}
                active={active}
              />
            ))}
          </ol>
        )}

        <EffectDropZone
          {...(onDropEffect !== undefined ? { onDrop: onDropEffect } : {})}
        />
      </div>
    </section>
  );
}
