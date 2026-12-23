import type { ReactElement } from "react";

import { AB_LABEL, AB_PANEL_HEADER, cx } from "../../../ui";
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
      <header className={cx(AB_PANEL_HEADER, "pairing__header")}>
        <div className="flex min-w-0 items-center gap-[6px]">
          <h2 className="m-0 truncate text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--ab-text)] pairing__title">
            Tablet pairing
          </h2>
          <span className={cx(AB_LABEL, "pairing__eyebrow")}>Remote</span>
        </div>
        <span
          className={`inline-flex h-[18px] flex-none items-center border bg-[var(--ab-stage)] px-[5px] text-[9px] font-bold uppercase leading-[1.2] tracking-[0.04em] whitespace-nowrap pairing__status ${
            lanEnabled
              ? "border-[var(--ab-green)] text-[var(--ab-green)] pairing__status--on"
              : "border-[var(--ab-line-soft)] text-[var(--ab-muted)]"
          }`}
          data-testid="pairing-lan-status"
        >
          {loading ? (
            <Skeleton width="4.5rem" height="0.65rem" />
          ) : lanEnabled ? (
            "LAN mode on"
          ) : (
            "LAN mode off"
          )}
        </span>
      </header>

      <p className="m-0 max-w-[46rem] px-[8px] pt-[6px] text-[10px] leading-[1.4] text-[var(--ab-muted)] pairing__lede">
        {loading ? (
          <Skeleton width="min(28rem, 100%)" height="0.7rem" />
        ) : lanEnabled ? (
          "Scan this code with the tablet camera. The code is single-use and expires; a fresh one appears here automatically."
        ) : (
          "LAN mode is off, so only this computer can reach the engine. Turn it on to pair a tablet on the same network."
        )}
      </p>
    </>
  );
}
