import type { ReactElement } from "react";

import { AB_BUTTON, cx } from "../../../ui";
import { isPairingCode } from "../utils/model";

interface PairingTokenSectionProps {
  readonly token: string | null;
  readonly code: string;
  readonly lanEnabled: boolean;
  readonly busy: boolean;
  readonly onPair?: ((code: string) => void) | undefined;
}

export function PairingTokenSection({
  token,
  code,
  lanEnabled,
  busy,
  onPair,
}: PairingTokenSectionProps): ReactElement {
  const canPairSelf =
    lanEnabled &&
    isPairingCode(code) &&
    token === null &&
    !busy &&
    onPair !== undefined;

  return (
    <>
      <span
        className="font-mono text-[10px] text-[var(--ab-muted)] pairing__token-state"
        data-testid="pairing-token-state"
        data-paired={token === null ? "false" : "true"}
      >
        {token === null
          ? "This browser is not paired"
          : "This browser is paired"}
      </span>

      {canPairSelf ? (
        <button
          className={cx(AB_BUTTON, "pairing__pair-self")}
          type="button"
          data-testid="pairing-pair-self"
          data-help="Pair this browser using the current desktop pairing code."
          onClick={() => {
            onPair?.(code);
          }}
        >
          Pair this browser
        </button>
      ) : null}
    </>
  );
}
