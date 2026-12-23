import { useState, type FormEvent, type ReactElement } from "react";

import type { ControlPairingState } from "../../api/client";
import { AB_LABEL, cx } from "../../ui";
import { Spinner } from "../loading";
import { isPairingCode, normalizePairingCode } from "./utils/model";

export interface PairingGateProps {
  pairing: ControlPairingState | null;
  busy?: boolean;
  initialCode?: string | null;
  onPair: (code: string) => void;
}

export function PairingGate({
  pairing,
  busy = false,
  initialCode = null,
  onPair,
}: PairingGateProps): ReactElement {
  const [code, setCode] = useState(initialCode ?? "");
  const [submitted, setSubmitted] = useState(false);
  const valid = isPairingCode(code);
  const lanOff = pairing !== null && !pairing.lanEnabled;

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (!valid || busy) return;

    setSubmitted(true);
    onPair(code);
  };

  return (
    <main
      className="m-0 mx-auto flex min-h-full w-[min(30rem,_100%)] flex-col justify-center gap-[10px] p-[12px] pairing-gate"
      aria-label="Pair this tablet"
      data-testid="pairing-gate"
    >
      <header className="pairing-gate__header">
        <p className={cx("m-0 mb-[3px]", AB_LABEL, "pairing-gate__eyebrow")}>
          Instrument Hub
        </p>
        <h1 className="m-0 text-[clamp(22px,_5vw,_28px)] font-semibold leading-[1.1] -tracking-[0.01em] text-[var(--ab-text-bright)] pairing-gate__title">
          Pair this tablet
        </h1>
      </header>

      <p className="m-0 text-[12px] leading-[1.5] text-[var(--ab-muted)] pairing-gate__lede">
        {lanOff
          ? "LAN mode is off on the desktop. Turn it on there, then scan the QR code again."
          : "Enter the six-digit code shown on the desktop next to the QR code."}
      </p>

      {initialCode !== null && !submitted && !lanOff ? (
        <p
          className="m-0 text-[12px] leading-[1.5] text-[var(--ab-muted)] pairing-gate__auto"
          data-testid="pairing-auto-code"
        >
          Scanned code {initialCode.slice(0, 3)} {initialCode.slice(3)}.
        </p>
      ) : null}

      <form
        className="flex flex-col gap-[4px] pairing-gate__form"
        onSubmit={submit}
      >
        <label
          className="text-[11px] font-semibold text-[var(--ab-muted)] pairing-gate__label"
          htmlFor="pairing-code"
        >
          Pairing code
        </label>
        <input
          id="pairing-code"
          className="min-h-[60px] w-full rounded-[0] border border-[var(--ab-line-soft)] bg-[var(--ab-deep)] p-[4px_8px] text-center font-mono text-[26px] tabular-nums tracking-[0.3em] text-[var(--ab-text-bright)] outline-none focus:border-[var(--ab-orange)] disabled:opacity-[0.5] pairing-gate__input"
          data-testid="pairing-code-input"
          data-help="Enter the six-digit code shown on the desktop to pair this tablet."
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={6}
          value={code}
          disabled={busy || lanOff}
          onChange={(event) => {
            setCode(normalizePairingCode(event.target.value));
          }}
        />

        <button
          className="inline-flex min-h-[52px] cursor-pointer touch-manipulation items-center justify-center gap-[6px] rounded-[0] border border-[var(--ab-orange)] bg-[var(--ab-orange)] px-[12px] text-[14px] font-bold text-[var(--ih-on-accent)] hover:border-[var(--ab-orange-bright)] hover:bg-[var(--ab-orange-bright)] disabled:cursor-default disabled:opacity-[0.45] pairing-gate__submit"
          data-testid="pairing-submit"
          data-help="Pair this browser with the desktop using the entered code."
          type="submit"
          disabled={!valid || busy || lanOff}
        >
          {busy ? <Spinner label="Pairing this browser" /> : null}
          {busy ? "Pairing…" : "Pair"}
        </button>
      </form>

      <p
        className="m-0 text-[12px] leading-[1.5] text-[var(--ab-muted)] pairing-gate__hint"
        data-testid="pairing-gate-hint"
      >
        The token stays in this browser; the desktop can forget it at any time.
      </p>
    </main>
  );
}
