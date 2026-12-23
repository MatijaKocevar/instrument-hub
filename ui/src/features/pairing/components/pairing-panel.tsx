import type { ReactElement } from "react";

import type { ControlPairingState } from "../../../api/client";
import { PairingCodeSection } from "./pairing-code-section";
import { PairingHeader } from "./pairing-header";
import { PairingLanToggle } from "./pairing-lan-toggle";
import { PairingQrSection } from "./pairing-qr-section";
import { PairingSkeleton } from "./pairing-skeleton";
import { PairingTokenSection } from "./pairing-token-section";

export interface PairingPanelProps {
  pairing: ControlPairingState | null;
  token: string | null;
  busy?: boolean;
  loading?: boolean;
  onToggleLan?: (enabled: boolean) => void;
  onForget?: () => void;
  onPair?: (code: string) => void;
}

export function PairingPanel({
  pairing,
  token,
  busy = false,
  loading = false,
  onToggleLan,
  onForget,
  onPair,
}: PairingPanelProps): ReactElement {
  const lanEnabled = pairing?.lanEnabled === true;
  const code = pairing?.code ?? "";
  const pairedClients = pairing?.pairedClients ?? 0;
  const canForget = lanEnabled && pairedClients > 0 && !busy;
  const canToggle = !busy && !loading && onToggleLan !== undefined;

  if (loading && pairing === null) return <PairingSkeleton />;

  return (
    <section
      className="flex min-w-[0] flex-col border border-[var(--ab-line)] bg-[var(--ab-row)] [--pairing-line:var(--ab-line)] [--pairing-card:var(--ab-row)] [--pairing-muted:var(--ab-muted)] pairing"
      aria-label="Tablet pairing"
      aria-busy={busy}
      data-testid="pairing"
      data-lan={lanEnabled ? "true" : "false"}
      data-paired-clients={pairedClients}
    >
      <PairingHeader lanEnabled={lanEnabled} />

      <div className="flex flex-col gap-[6px] p-[8px]">
        <div className="flex flex-wrap items-center gap-[6px] pairing__actions">
          <PairingLanToggle
            lanEnabled={lanEnabled}
            disabled={!canToggle}
            onToggle={onToggleLan}
          />

          <PairingTokenSection
            token={token}
            code={code}
            lanEnabled={lanEnabled}
            busy={busy}
            onPair={onPair}
          />
        </div>

        {lanEnabled && pairing !== null ? (
          <div className="grid grid-cols-[auto_minmax(0,_1fr)] items-start gap-[12px] border-t border-[var(--ab-line)] pt-[8px] max-[640px]:grid-cols-[minmax(0,_1fr)] pairing__body">
            <PairingQrSection pairing={pairing} />
            <PairingCodeSection
              pairing={pairing}
              canForget={canForget}
              onForget={onForget}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
