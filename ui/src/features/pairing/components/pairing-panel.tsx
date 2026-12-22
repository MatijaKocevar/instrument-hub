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
      className="[--pairing-line:var(--ih-border)] [--pairing-card:var(--ih-panel)] [--pairing-muted:var(--ih-muted)] flex flex-col gap-[var(--ih-space-3)] p-[var(--ih-space-3)] [border:1px_solid_var(--pairing-line)] rounded-[var(--ih-radius)] [background:linear-gradient(180deg,_#2d2d2d_0%,_#282828_100%)] shadow-[var(--ih-shadow)] [&_button]:min-h-[44px] [&_button]:min-w-[44px] [&_button]:p-[4px_12px] [&_button]:[border:1px_solid_var(--ih-border-strong)] [&_button]:rounded-[var(--ih-radius)] [&_button]:[background:var(--ih-panel-raised)] [&_button]:text-[var(--ih-text)] [&_button]:[font:inherit] [&_button]:text-[13px] [&_button]:font-medium [&_button]:[touch-action:manipulation] [&_button]:cursor-pointer [&_button:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&_button:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&_button:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&_button:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&_button:focus-visible]:outline-offset-[1px] [&_button:disabled]:opacity-[0.45] [&_button:disabled]:cursor-default pairing"
      aria-label="Tablet pairing"
      aria-busy={busy}
      data-testid="pairing"
      data-lan={lanEnabled ? "true" : "false"}
      data-paired-clients={pairedClients}
    >
      <PairingHeader lanEnabled={lanEnabled} />

      <div className="flex items-center gap-[var(--ih-space-2)] flex-wrap pairing__actions">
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
        <div className="grid grid-cols-[auto_minmax(0,_1fr)] gap-[var(--ih-space-4)] items-start max-[640px]:grid-cols-[minmax(0,_1fr)] pairing__body">
          <PairingQrSection pairing={pairing} />
          <PairingCodeSection
            pairing={pairing}
            canForget={canForget}
            onForget={onForget}
          />
        </div>
      ) : null}
    </section>
  );
}
