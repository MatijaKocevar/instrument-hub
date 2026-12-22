import type { ReactElement } from "react";

import type { EffectDragPayload } from "../grid";

import type {
  ControlFxChain,
  ControlFxInsertUpdate,
} from "../../api/client";
import { InsertChain } from "./components/insert-chain";
import { MasterOutputCard } from "./components/master-output-card";

export interface MasterPageProps {
  readonly chain: ControlFxChain | null;
  readonly chainUnavailable?: boolean;
  readonly chainBusy?: boolean;
  readonly gain: number;
  readonly balance: number;
  readonly loading?: boolean;
  readonly onDropEffect?: (payload: EffectDragPayload) => void;
  readonly onRemoveInsert?: (index: number) => void;
  readonly onToggleBypass?: (index: number, bypassed: boolean) => void;
  readonly onMoveInsert?: (from: number, to: number) => void;
  readonly onUpdateInsert?: (
    index: number,
    update: ControlFxInsertUpdate,
  ) => void;
  readonly onRetryChain?: () => void;
}

export function MasterPage({
  chain,
  chainUnavailable = false,
  chainBusy,
  gain,
  balance,
  loading = false,
  onDropEffect,
  onRemoveInsert,
  onToggleBypass,
  onMoveInsert,
  onUpdateInsert,
  onRetryChain,
}: MasterPageProps): ReactElement {
  return (
    <section
      className="flex flex-auto flex-col gap-[var(--ih-space-2)] min-w-[0] min-h-[0] max-[900px]:flex-none [.stage\_\_instrument_&]:min-h-[0] [.stage\_\_instrument_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_&]:overflow-visible instrument instrument--master"
      data-testid="master-page"
      data-slot={-1}
      data-loading={loading ? "true" : "false"}
      aria-busy={loading}
    >
      <InsertChain
        slot={-1}
        context="master"
        chain={chain}
        chainUnavailable={chainUnavailable}
        chainBusy={chainBusy === true}
        leading={
          <MasterOutputCard gain={gain} balance={balance} chain={chain} />
        }
        {...(onDropEffect !== undefined ? { onDropEffect } : {})}
        {...(onRemoveInsert !== undefined
          ? {
              onRemoveInsert: (_slot, index) => {
                onRemoveInsert(index);
              },
            }
          : {})}
        {...(onToggleBypass !== undefined
          ? {
              onToggleBypass: (_slot, index, bypassed) => {
                onToggleBypass(index, bypassed);
              },
            }
          : {})}
        {...(onMoveInsert !== undefined
          ? {
              onMoveInsert: (_slot, from, to) => {
                onMoveInsert(from, to);
              },
            }
          : {})}
        {...(onUpdateInsert !== undefined
          ? {
              onUpdateInsert: (_slot, index, update) => {
                onUpdateInsert(index, update);
              },
            }
          : {})}
        {...(onRetryChain !== undefined ? { onRetryChain } : {})}
      />
    </section>
  );
}
