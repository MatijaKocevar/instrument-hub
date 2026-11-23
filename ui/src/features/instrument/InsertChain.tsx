import type { ReactElement } from "react";

import type {
  ControlFxChain,
  ControlFxInsertRequest,
  ControlFxInsertUpdate,
  ControlFxTunerState,
  ControlPlugin,
  ControlTrack,
} from "../../api/client";
import { Skeleton } from "../loading";
import { InsertAdd } from "./InsertAdd";
import { InsertChainSkeleton } from "./InsertChainSkeleton";
import { InsertRow } from "./InsertRow";
import { latencyReadout } from "./latencyReadout";
import { hotFxName } from "./tracks";
import "./hotFx.css";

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
  active = false,
  onRetryChain,
  onAssignHotFx,
}: InsertChainProps): ReactElement {
  const inserts = chain?.inserts ?? [];
  const missing = chain === null || chain === undefined;
  const showSkeleton = missing && !chainUnavailable;

  return (
    <section
      className="instrument__card instrument__chain-card"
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
      <header className="instrument__card-head">
        <h3 className="instrument__card-title">
          {context === "master" ? "Master chain" : "Insert chain"}
        </h3>
        <span className="instrument__card-hint" data-testid="fx-latency-total">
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
          className="instrument__hot-summary"
          data-testid="track-hot-summary"
          data-track-index={track.index}
          data-hot-1={hotFxName(track, 0)}
          data-hot-2={hotFxName(track, 1)}
        >
          <span>Hot FX 1 · {hotFxName(track, 0)}</span>
          <span>Hot FX 2 · {hotFxName(track, 1)}</span>
        </p>
      ) : null}

      <dl className="instrument__meta instrument__meta--row">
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

      <div className="instrument__chain-row">
        {missing ? (
          showSkeleton ? (
            <InsertChainSkeleton />
          ) : (
            <div className="instrument__unavailable" role="status">
              <span>Insert chain unavailable.</span>
              {onRetryChain === undefined ? null : (
                <button
                  className="instrument__button instrument__button--small"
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
          <p className="instrument__empty" data-testid="fx-empty">
            No inserts yet. Load one to start the chain.
          </p>
        ) : (
          <ol className="instrument__inserts" data-testid="fx-inserts">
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
