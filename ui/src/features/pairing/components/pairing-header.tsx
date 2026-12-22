import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

interface PairingHeaderProps {
  readonly lanEnabled: boolean;
  readonly loading?: boolean;
}

export function PairingHeader({
  lanEnabled,
  loading = false,
}: PairingHeaderProps): ReactElement {
  return (
    <>
      <header className="flex items-start justify-between gap-[var(--ih-space-2)] flex-wrap pb-[var(--ih-space-2)] [border-bottom:1px_solid_var(--ih-border)] pairing__header">
        <div>
          <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase pairing__eyebrow">
            Remote
          </p>
          <h2 className="m-[0] text-[var(--ih-text-bright)] text-[15px] font-semibold pairing__title">
            Tablet pairing
          </h2>
        </div>
        <span
          className={`p-[2px_7px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-muted)] text-[11px] font-bold tracking-[0.06em] uppercase whitespace-nowrap status-pill [border:1px_solid_var(--pairing-line)] text-[var(--pairing-muted)] pairing__status${lanEnabled ? " [border-color:var(--ih-success)] text-[var(--ih-success)] pairing__status--on" : ""}`}
          data-testid="pairing-lan-status"
        >
          {loading ? (
            <Skeleton width="6.5rem" height="0.95rem" />
          ) : lanEnabled ? (
            "LAN mode on"
          ) : (
            "LAN mode off"
          )}
        </span>
      </header>

      <p className="m-[0] max-w-[46rem] text-[var(--pairing-muted)] text-[13px] leading-[1.5] pairing__lede">
        {loading ? (
          <Skeleton width="min(28rem, 100%)" height="0.9rem" />
        ) : lanEnabled ? (
          "Scan this code with the tablet camera. The code is single-use and expires; a fresh one appears here automatically."
        ) : (
          "LAN mode is off, so only this computer can reach the engine. Turn it on to pair a tablet on the same network."
        )}
      </p>
    </>
  );
}
