import type { ReactElement } from "react";

import type { ControlPairingState } from "../../../api/client";
import { formatCodeLifetime, spacedPairingCode } from "../utils/model";

interface PairingCodeSectionProps {
  readonly pairing: ControlPairingState;
  readonly canForget: boolean;
  readonly onForget?: (() => void) | undefined;
}

export function PairingCodeSection({
  pairing,
  canForget,
  onForget,
}: PairingCodeSectionProps): ReactElement {
  const code = pairing.code;
  const pairedClients = pairing.pairedClients;

  return (
    <div className="flex flex-col gap-[var(--ih-space-2)] min-w-[0] pairing__details">
      <p className="m-[0] text-[var(--pairing-muted)] text-[11px] font-bold tracking-[0.1em] uppercase pairing__label">
        Pairing code
      </p>
      <p
        className="m-[0] [font-family:var(--ih-mono)] text-[clamp(24px,_4vw,_36px)] font-medium tracking-[0.18em] [font-variant-numeric:tabular-nums] text-[var(--ih-text-bright)] pairing__code"
        data-testid="pairing-code"
        data-code={code}
      >
        {spacedPairingCode(code)}
      </p>

      <dl className="grid gap-[0] m-[0] [&_div]:flex [&_div]:justify-between [&_div]:gap-[var(--ih-space-2)] [&_div]:[border-bottom:1px_solid_var(--ih-border)] [&_div]:p-[4px_0] [&_dt]:text-[var(--pairing-muted)] [&_dt]:text-[12px] [&_dd]:m-[0] [&_dd]:text-[var(--ih-text)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:text-[12px] [&_dd]:text-right [&_dd]:[overflow-wrap:anywhere] pairing__meta">
        <div>
          <dt>Expires in</dt>
          <dd data-testid="pairing-expiry">
            {formatCodeLifetime(pairing.codeExpiresInMs)}
          </dd>
        </div>
        <div>
          <dt>Paired tablets</dt>
          <dd data-testid="pairing-clients">{pairedClients}</dd>
        </div>
        <div>
          <dt>Remote URL</dt>
          <dd>
            <code data-testid="pairing-payload">{pairing.payload}</code>
          </dd>
        </div>
      </dl>

      <button
        className="self-start pairing__forget"
        type="button"
        data-testid="pairing-forget"
        disabled={!canForget}
        onClick={() => {
          onForget?.();
        }}
      >
        Forget paired tablets
      </button>
    </div>
  );
}
