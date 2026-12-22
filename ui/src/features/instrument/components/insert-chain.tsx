import type { ReactElement, ReactNode } from "react";

import type {
  ControlFxChain,
  ControlFxInsertUpdate,
  ControlFxMeterState,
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
      <div className="flex flex-auto items-stretch gap-[var(--ih-space-2)] min-w-[0] min-h-[0] overflow-x-auto pb-[var(--ih-space-1)] [scrollbar-color:var(--ih-border-strong)_var(--ih-inset)] instrument__chain-row">
        {leading}

        {missing ? (
          showSkeleton ? (
            <InsertChainSkeleton />
          ) : (
            <div
              className="flex flex-none w-[288px] h-full min-h-0 items-center justify-between gap-[var(--ih-space-2)] p-[10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[13px] max-[720px]:basis-[240px] max-[720px]:w-[240px] instrument__unavailable"
              role="status"
            >
              <span>Insert chain unavailable.</span>
              {onRetryChain === undefined ? null : (
                <button
                  className="min-h-[36px] p-[2px_8px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[12px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] instrument__button instrument__button--small"
                  type="button"
                  data-testid="fx-retry"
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
            className="grid flex-none w-[288px] h-full min-h-0 m-[0] p-[var(--ih-space-2)] [place-items:center] [border:1px_dashed_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] text-[var(--ih-muted)] text-[13px] text-center max-[720px]:basis-[240px] max-[720px]:w-[240px] instrument__empty"
            data-testid="fx-empty"
          >
            No effects yet. Drag one onto the track or into the drop area.
          </p>
        ) : (
          <ol
            className="flex flex-none gap-[var(--ih-space-2)] m-[0] p-[0] [list-style:none] instrument__inserts"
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
                {...(onReadMeter !== undefined ? { onReadMeter } : {})}
                active={active}
              />
            ))}
          </ol>
        )}

        <EffectDropZone {...(onDropEffect !== undefined ? { onDrop: onDropEffect } : {})} />
      </div>
    </section>
  );
}
