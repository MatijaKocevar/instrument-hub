import type { ReactElement } from "react";

import type { ControlPairingState } from "../../../api/client";
import { AB_BUTTON_DANGER, AB_LABEL, cx } from "../../../ui";
import { formatCodeLifetime, spacedPairingCode } from "../utils/model";

interface PairingCodeSectionProps {
  readonly pairing: ControlPairingState;
  readonly canForget: boolean;
  readonly onForget?: (() => void) | undefined;
}

const META_LIST =
  "m-0 grid [&>div]:flex [&>div]:justify-between [&>div]:gap-[8px] [&>div]:border-b [&>div]:border-[var(--ab-line)] [&>div]:py-[3px] [&>div:last-child]:border-b-0 [&_dt]:text-[10px] [&_dt]:text-[var(--ab-muted)] [&_dd]:m-0 [&_dd]:text-right [&_dd]:font-mono [&_dd]:text-[10px] [&_dd]:tabular-nums [&_dd]:text-[var(--ab-text)] [&_dd]:[overflow-wrap:anywhere] [&_code]:font-mono [&_code]:text-[10px]";

export function PairingCodeSection({
  pairing,
  canForget,
  onForget,
}: PairingCodeSectionProps): ReactElement {
  const code = pairing.code;
  const pairedClients = pairing.pairedClients;

  return (
    <div className="flex min-w-[0] flex-col gap-[5px] pairing__details">
      <p className={cx("m-0", AB_LABEL, "pairing__label")}>Pairing code</p>
      <p
        className="m-0 font-mono text-[22px] font-semibold leading-none tracking-[0.16em] tabular-nums text-[var(--ab-text-bright)] pairing__code"
        data-testid="pairing-code"
        data-code={code}
      >
        {spacedPairingCode(code)}
      </p>

      <dl className={cx(META_LIST, "pairing__meta")}>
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
        className={cx(
          AB_BUTTON_DANGER,
          "h-[22px] self-start px-[8px] text-[11px] pairing__forget",
        )}
        type="button"
        data-testid="pairing-forget"
        data-help="Sign out every paired tablet; this desktop re-pairs itself automatically while LAN mode stays on."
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
