import type { ReactElement } from "react";

import type {
  ControlFxChain,
  ControlFxInsertRequest,
  ControlFxInsertUpdate,
  ControlPlugin,
} from "../../api/client";
import { InsertChain } from "./InsertChain";
import { MasterInstrumentStrip } from "./MasterInstrumentStrip";
import { MasterOutputCard } from "./MasterOutputCard";
import "./instrument.css";

export interface MasterPageProps {
  readonly chain: ControlFxChain | null;
  readonly chainUnavailable?: boolean;
  readonly chainBusy?: boolean;
  readonly plugins?: readonly ControlPlugin[] | null;
  readonly gain: number;
  readonly balance: number;
  readonly metersUrl?: string;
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
  readonly onSetGain?: (gain: number) => void;
  readonly onSetBalance?: (balance: number) => void;
}

export function MasterPage({
  chain,
  chainUnavailable = false,
  chainBusy = false,
  plugins = null,
  gain,
  balance,
  metersUrl = "",
  loading = false,
  onAddInsert,
  onRemoveInsert,
  onToggleBypass,
  onMoveInsert,
  onUpdateInsert,
  onRetryChain,
  onSetGain,
  onSetBalance,
}: MasterPageProps): ReactElement {
  return (
    <section
      className="instrument instrument--master"
      data-testid="master-page"
      data-slot={-1}
      data-loading={loading ? "true" : "false"}
      aria-busy={loading}
    >
      <header className="instrument__head">
        <p className="instrument__eyebrow">Instrument · Master</p>
        <h2 className="instrument__title" data-testid="master-page-title">
          Master
        </h2>
        <div className="instrument__head-meta">
          <p className="instrument__lede">Main out · master inserts</p>
          <div className="instrument__badges">
            <span className="instrument__badge">Main out</span>
            <span className="instrument__badge">Stereo</span>
          </div>
        </div>
      </header>

      <div className="instrument__workspace">
        <div className="instrument__grid">
          <MasterOutputCard gain={gain} balance={balance} chain={chain} />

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

        <MasterInstrumentStrip
          gain={gain}
          balance={balance}
          metersUrl={metersUrl}
          onSetGain={onSetGain}
          onSetBalance={onSetBalance}
        />
      </div>
    </section>
  );
}
