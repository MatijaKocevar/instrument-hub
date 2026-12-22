import { useState, type FormEvent, type ReactElement } from "react";

import type { ControlPairingState } from "../../api/client";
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
      className="flex flex-col gap-[var(--ih-space-3)] w-[min(30rem,_100%)] min-h-[100%] m-[0_auto] p-[var(--ih-space-4)] justify-center pairing-gate"
      aria-label="Pair this tablet"
      data-testid="pairing-gate"
    >
      <header className="pairing-gate__header">
        <p className="m-[0_0_3px] text-[var(--ih-muted)] text-[11px] font-bold tracking-[0.12em] uppercase pairing-gate__eyebrow">
          Instrument Hub
        </p>
        <h1 className="m-[0] text-[clamp(22px,_5vw,_30px)] font-semibold leading-[1.1] -tracking-[0.01em] text-[var(--ih-text-bright)] pairing-gate__title">
          Pair this tablet
        </h1>
      </header>

      <p className="m-[0] text-[var(--ih-muted)] text-[13px] leading-[1.5] pairing-gate__lede">
        {lanOff
          ? "LAN mode is off on the desktop. Turn it on there, then scan the QR code again."
          : "Enter the six-digit code shown on the desktop next to the QR code."}
      </p>

      {initialCode !== null && !submitted && !lanOff ? (
        <p
          className="m-[0] text-[var(--ih-muted)] text-[13px] leading-[1.5] pairing-gate__auto"
          data-testid="pairing-auto-code"
        >
          Scanned code {initialCode.slice(0, 3)} {initialCode.slice(3)}.
        </p>
      ) : null}

      <form
        className="flex flex-col gap-[var(--ih-space-1)] pairing-gate__form"
        onSubmit={submit}
      >
        <label
          className="text-[var(--ih-muted)] text-[12px] font-semibold pairing-gate__label"
          htmlFor="pairing-code"
        >
          Pairing code
        </label>
        <input
          id="pairing-code"
          className="w-[100%] min-h-[60px] p-[4px_8px] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius)] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] [font-family:var(--ih-mono)] text-[26px] [font-variant-numeric:tabular-nums] tracking-[0.3em] text-center [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] pairing-gate__input"
          data-testid="pairing-code-input"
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
          className="inline-flex min-h-[52px] items-center justify-center gap-[var(--ih-space-1)] [border:1px_solid_var(--ih-accent)] rounded-[var(--ih-radius)] [background:var(--ih-accent)] text-[var(--ih-on-accent)] [font:inherit] text-[14px] font-bold cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-accent-bright)] [&:hover:not(:disabled)]:[background:var(--ih-accent-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-default pairing-gate__submit"
          data-testid="pairing-submit"
          type="submit"
          disabled={!valid || busy || lanOff}
        >
          {busy ? <Spinner label="Pairing this browser" /> : null}
          {busy ? "Pairing…" : "Pair"}
        </button>
      </form>

      <p
        className="m-[0] text-[var(--ih-muted)] text-[13px] leading-[1.5] pairing-gate__hint"
        data-testid="pairing-gate-hint"
      >
        The token stays in this browser; the desktop can forget it at any time.
      </p>
    </main>
  );
}
