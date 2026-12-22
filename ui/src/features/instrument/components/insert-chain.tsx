import type { ReactElement } from "react";

import type {
  ControlFxChain,
  ControlFxInsertRequest,
  ControlFxInsertUpdate,
  ControlFxMeterState,
  ControlFxTunerState,
  ControlPlugin,
  ControlTrack,
} from "../../../api/client";
import { Skeleton } from "../../loading";
import { InsertAdd } from "./insert-add";
import { InsertChainSkeleton } from "./insert-chain-skeleton";
import { InsertRow } from "./insert-row";
import { latencyReadout } from "../utils/latency-readout";
import { hotFxName } from "../utils/tracks";

interface InsertChainProps {
  readonly slot: number;
  readonly context?: "patch" | "master";
  readonly chain?: ControlFxChain | null;
  readonly chainUnavailable?: boolean;
  readonly chainBusy?: boolean;
  readonly plugins?: readonly ControlPlugin[] | null;
  readonly track?: ControlTrack | null;
  readonly onAddInsert?: (slot: number, insert: ControlFxInsertRequest) => void;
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
  readonly onAssignHotFx?: (
    trackIndex: number,
    hot: number,
    insertId: string | null,
  ) => void;
}

export function InsertChain({
  slot,
  context = "patch",
  chain,
  chainUnavailable = false,
  chainBusy,
  plugins,
  track = null,
  onAddInsert,
  onRemoveInsert,
  onToggleBypass,
  onMoveInsert,
  onUpdateInsert,
  onReadTuner,
  onReadMeter,
  active = false,
  onRetryChain,
  onAssignHotFx,
}: InsertChainProps): ReactElement {
  const inserts = chain?.inserts ?? [];
  const missing = chain === null || chain === undefined;
  const showSkeleton = missing && !chainUnavailable;

  return (
    <section
      className="flex flex-col gap-[var(--ih-space-2)] min-w-[0] p-[12px_var(--ih-space-3)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] instrument__card flex-auto max-[900px]:flex-none [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:gap-[var(--ih-space-1)] [.stage\_\_instrument_&]:min-h-[0] [.stage\_\_instrument_&]:p-[8px_10px] max-[900px]:[.stage\_\_instrument_&]:flex-none instrument__chain-card"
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
      <header className="flex items-baseline justify-between gap-[var(--ih-space-2)] pb-[6px] [border-bottom:1px_solid_var(--ih-border)] [.stage\_\_instrument_.instrument\_\_source-card_&]:hidden [.stage\_\_instrument_.instrument\_\_chain-card_&]:pb-[4px] instrument__card-head">
        <h3 className="m-[0] text-[var(--ih-text-bright)] text-[13px] font-bold tracking-[0.1em] uppercase instrument__card-title">
          {context === "master" ? "Master chain" : "Insert chain"}
        </h3>
        <span
          className="text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] text-right instrument__card-hint"
          data-testid="fx-latency-total"
        >
          {missing ? (
            showSkeleton ? (
              <Skeleton width="8rem" height="0.75rem" />
            ) : (
              "latency unavailable"
            )
          ) : (
            latencyReadout(chain.latencySamples, chain.latencyMs)
          )}
        </span>
      </header>

      {track !== null ? (
        <p
          className="flex flex-wrap gap-[var(--ih-space-1)] m-[0] text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[11px] [&_span]:p-[2px_6px] [&_span]:[border:1px_solid_var(--ih-border)] [&_span]:rounded-[var(--ih-radius-sm)] [&_span]:[background:var(--ih-inset)] [&_span]:whitespace-nowrap instrument__hot-summary"
          data-testid="track-hot-summary"
          data-track-index={track.index}
          data-hot-1={hotFxName(track, 0)}
          data-hot-2={hotFxName(track, 1)}
        >
          <span>Hot FX 1 · {hotFxName(track, 0)}</span>
          <span>Hot FX 2 · {hotFxName(track, 1)}</span>
        </p>
      ) : null}

      <dl className="[.instrument\_\_source-summary_&]:flex [.instrument\_\_source-summary_&]:flex-[0_1_auto] [.instrument\_\_source-summary_&]:flex-wrap [.instrument\_\_source-summary_&]:gap-[var(--ih-space-1)_var(--ih-space-3)] [.instrument\_\_source-summary_&]:ml-[auto] grid grid-cols-[repeat(auto-fit,_minmax(120px,_1fr))] gap-[var(--ih-space-2)] m-[0] [&_div]:min-w-[0] [&_dt]:text-[var(--ih-muted)] [&_dt]:text-[12px] [&_dt]:tracking-[0.08em] [&_dt]:uppercase [&_dd]:m-[1px_0_0] [&_dd]:text-[var(--ih-text)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:text-[13px] [&_dd]:[font-variant-numeric:tabular-nums] [&_dd]:[overflow-wrap:anywhere] max-[720px]:[.instrument\_\_source-summary_&]:ml-[0] instrument__meta flex flex-wrap gap-[var(--ih-space-1)_var(--ih-space-3)] m-[0] [&_>div]:flex [&_>div]:items-baseline [&_>div]:gap-[5px] [&_dt]:text-[11px] [&_dd]:m-[0] [&_dd]:text-[12px] instrument__meta--row">
        {context === "patch" ? (
          <div>
            <dt>Instrument</dt>
            <dd data-testid="fx-latency-instrument">
              {missing ? (
                showSkeleton ? (
                  <Skeleton width="4rem" height="0.85rem" />
                ) : (
                  "0 smp"
                )
              ) : (
                `${String(chain.instrumentLatencySamples)} smp`
              )}
            </dd>
          </div>
        ) : null}
        <div>
          <dt>Inserts</dt>
          <dd data-testid="fx-latency-inserts">
            {missing ? (
              showSkeleton ? (
                <Skeleton width="4rem" height="0.85rem" />
              ) : (
                "0 smp"
              )
            ) : (
              `${String(chain.fxLatencySamples)} smp`
            )}
          </dd>
        </div>
        <div>
          <dt>Chain</dt>
          <dd>
            {missing ? (
              showSkeleton ? (
                <Skeleton width="2rem" height="0.85rem" />
              ) : (
                String(inserts.length)
              )
            ) : (
              String(inserts.length)
            )}
          </dd>
        </div>
      </dl>

      <div className="[.instrument\_\_chain-card_&]:flex-auto [.instrument\_\_chain-card_&]:min-h-[172px] flex items-stretch gap-[var(--ih-space-2)] min-w-[0] overflow-x-auto pb-[var(--ih-space-1)] [scrollbar-color:var(--ih-border-strong)_var(--ih-inset)] max-[900px]:[.instrument\_\_chain-card_&]:flex-none [.stage\_\_instrument_.instrument\_\_chain-card_&]:flex-auto [.stage\_\_instrument_.instrument\_\_chain-card_&]:min-h-[150px] max-[900px]:[.stage\_\_instrument_.instrument\_\_chain-card_&]:flex-none max-[900px]:[.stage\_\_instrument_.instrument\_\_chain-card_&]:min-h-[172px] instrument__chain-row">
        {missing ? (
          showSkeleton ? (
            <InsertChainSkeleton />
          ) : (
            <div
              className="flex items-center justify-between gap-[var(--ih-space-2)] min-h-[3rem] m-[0] p-[var(--ih-space-1)_var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[13px] instrument__unavailable"
              role="status"
            >
              <span>Insert chain unavailable.</span>
              {onRetryChain === undefined ? null : (
                <button
                  className="min-h-[44px] min-w-[44px] p-[4px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed inline-flex items-center justify-center gap-[var(--ih-space-1)] [.instrument\_\_add_&]:w-[100%] [.stage\_\_instrument_.instrument\_\_source-card_&]:min-h-[34px] [.stage\_\_instrument_.instrument\_\_source-card_&]:p-[2px_8px] [.stage\_\_instrument_.instrument\_\_source-card_&]:text-[12px] instrument__button min-h-[36px] p-[2px_8px] text-[12px] instrument__button--small"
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
            className="m-[0] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] text-[var(--ih-muted)] text-[14px] [.instrument\_\_chain-row_&]:grid [.instrument\_\_chain-row_&]:flex-[0_0_264px] [.instrument\_\_chain-row_&]:w-[264px] [.instrument\_\_chain-row_&]:min-h-[172px] [.instrument\_\_chain-row_&]:[place-items:center] [.instrument\_\_chain-row_&]:border-dashed [.instrument\_\_chain-row_&]:text-center max-[720px]:[.instrument\_\_chain-row_&]:basis-[240px] max-[720px]:[.instrument\_\_chain-row_&]:w-[240px] instrument__empty"
            data-testid="fx-empty"
          >
            No inserts yet. Load one to start the chain.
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
                track={track}
                {...(onRemoveInsert !== undefined ? { onRemoveInsert } : {})}
                {...(onToggleBypass !== undefined ? { onToggleBypass } : {})}
                {...(onMoveInsert !== undefined ? { onMoveInsert } : {})}
                {...(onUpdateInsert !== undefined ? { onUpdateInsert } : {})}
                {...(onReadTuner !== undefined ? { onReadTuner } : {})}
                {...(onReadMeter !== undefined ? { onReadMeter } : {})}
                active={active}
                {...(onAssignHotFx !== undefined ? { onAssignHotFx } : {})}
              />
            ))}
          </ol>
        )}

        <InsertAdd
          slot={slot}
          showTuner={context !== "master"}
          {...(plugins !== undefined ? { plugins } : {})}
          existingIds={inserts.map((insert) => insert.id)}
          {...(chainBusy !== undefined ? { chainBusy } : {})}
          {...(onAddInsert !== undefined ? { onAddInsert } : {})}
        />
      </div>
    </section>
  );
}
