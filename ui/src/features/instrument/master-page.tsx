import type { ReactElement } from "react";

import type {
  ControlFxChain,
  ControlFxInsertRequest,
  ControlFxInsertUpdate,
  ControlPlugin,
} from "../../api/client";
import { InsertChain } from "./components/insert-chain";
import { MasterOutputCard } from "./components/master-output-card";

export interface MasterPageProps {
  readonly chain: ControlFxChain | null;
  readonly chainUnavailable?: boolean;
  readonly chainBusy?: boolean;
  readonly plugins?: readonly ControlPlugin[] | null;
  readonly gain: number;
  readonly balance: number;
  readonly loading?: boolean;
  readonly onAddInsert?: (insert: ControlFxInsertRequest) => void;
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
  chainBusy = false,
  plugins = null,
  gain,
  balance,
  loading = false,
  onAddInsert,
  onRemoveInsert,
  onToggleBypass,
  onMoveInsert,
  onUpdateInsert,
  onRetryChain,
}: MasterPageProps): ReactElement {
  return (
    <section
      className="[.app[data-route=instrument]_&]:flex-auto [.app[data-route=instrument]_&]:min-h-[0] flex flex-col gap-[var(--ih-space-3)] min-w-[0] min-h-[0] max-[900px]:[.app[data-route=instrument]_&]:flex-none [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:gap-[var(--ih-space-1)] [.stage\_\_instrument_&]:min-h-[0] [.stage\_\_instrument_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_&]:flex-none max-[900px]:[.stage\_\_instrument_&]:overflow-visible instrument instrument--master"
      data-testid="master-page"
      data-slot={-1}
      data-loading={loading ? "true" : "false"}
      aria-busy={loading}
    >
      <header className="flex flex-col gap-[2px] pb-[var(--ih-space-2)] [border-bottom:1px_solid_var(--ih-border)] [.stage\_\_instrument_&]:flex [.stage\_\_instrument_&]:flex-row [.stage\_\_instrument_&]:flex-wrap [.stage\_\_instrument_&]:items-center [.stage\_\_instrument_&]:gap-[4px_var(--ih-space-2)] [.stage\_\_instrument_&]:pb-[var(--ih-space-1)] instrument__head">
        <p className="m-[0] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase [.stage\_\_instrument_&]:hidden instrument__eyebrow">
          Instrument · Master
        </p>
        <h2
          className="m-[0] text-[var(--ih-text-bright)] text-[20px] font-semibold leading-[1.2] [.stage\_\_instrument_&]:text-[17px] [.stage\_\_instrument_&]:leading-[1.2] instrument__title"
          data-testid="master-page-title"
        >
          Master
        </h2>
        <div className="flex flex-wrap items-center gap-[2px_var(--ih-space-2)] mt-[2px] [.stage\_\_instrument_&]:flex [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:items-center [.stage\_\_instrument_&]:gap-[var(--ih-space-2)] [.stage\_\_instrument_&]:min-w-[0] [.stage\_\_instrument_&]:mt-[0] instrument__head-meta">
          <p className="m-[0] text-[var(--ih-muted)] text-[13px] [.stage\_\_instrument_&]:overflow-hidden [.stage\_\_instrument_&]:text-[12px] [.stage\_\_instrument_&]:text-ellipsis [.stage\_\_instrument_&]:whitespace-nowrap instrument__lede">
            Main out · master inserts
          </p>
          <div className="flex flex-wrap items-center gap-[var(--ih-space-1)] mt-[2px] [.instrument\_\_head-meta_&]:mt-[0] [.instrument\_\_head-meta_&]:ml-[auto] instrument__badges">
            <span className="inline-flex items-center gap-[3px] p-[1px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-text)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] tracking-[0.02em] uppercase whitespace-nowrap instrument__badge">
              Main out
            </span>
            <span className="inline-flex items-center gap-[3px] p-[1px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-text)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] tracking-[0.02em] uppercase whitespace-nowrap instrument__badge">
              Stereo
            </span>
          </div>
        </div>
      </header>

      <MasterOutputCard gain={gain} balance={balance} chain={chain} />

      <div className="grid grid-cols-[minmax(0,_1fr)] items-stretch gap-[var(--ih-space-3)] min-w-[0] min-h-[0] flex-auto max-[900px]:grid-cols-[minmax(0,_1fr)] [.stage\_\_instrument_&]:grid-cols-[minmax(0,_1fr)] [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:min-h-[0] max-[900px]:[.stage\_\_instrument_&]:flex-none instrument__workspace">
        <div className="flex flex-col gap-[var(--ih-space-1)] min-w-[0] min-h-[0] overflow-y-auto [scrollbar-color:var(--ih-border-strong)_var(--ih-inset)] max-[900px]:overflow-y-visible [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:gap-[var(--ih-space-1)] [.stage\_\_instrument_&]:min-h-[0] [.stage\_\_instrument_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_&]:flex-none max-[900px]:[.stage\_\_instrument_&]:overflow-visible instrument__grid">
          <InsertChain
            slot={-1}
            context="master"
            chain={chain}
            chainUnavailable={chainUnavailable}
            chainBusy={chainBusy}
            plugins={plugins}
            {...(onAddInsert !== undefined
              ? {
                  onAddInsert: (_slot, insert) => {
                    onAddInsert(insert);
                  },
                }
              : {})}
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
        </div>
      </div>
    </section>
  );
}
