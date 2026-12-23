import type { ReactElement } from "react";

import { pad2 } from "../utils/format";
import type { RemotePatch } from "../utils/model";

export interface TrackButtonProps {
  readonly patch: RemotePatch;
  readonly index: number;
  readonly armed: boolean;
  readonly onSelect: ((slot: number) => void) | undefined;
}

export function TrackButton({
  patch,
  index,
  armed,
  onSelect,
}: TrackButtonProps): ReactElement {
  const label =
    patch.instrumentName === patch.name
      ? patch.name
      : `${patch.name}, ${patch.instrumentName}`;

  return (
    <button
      className={`[.remote_button&]:flex [.remote_button&]:flex-col [.remote_button&]:items-start [.remote_button&]:justify-center [.remote_button&]:gap-[2px] [.remote_button&]:min-h-[64px] [.remote_button&]:p-[10px_12px] [.remote_button&]:overflow-hidden [.remote_button&]:text-left max-[430px]:[.remote_button&]:p-[8px_10px] remote__track${armed ? " [.remote_button&]:[border-color:var(--ab-orange)] [.remote_button&]:[border-left-width:4px] [.remote_button&]:[background:var(--ab-orange-soft)] [.remote[data-contrast=high]_button&]:[border-color:var(--ab-orange)] [.remote[data-contrast=high]_button&]:[background:var(--remote-bg)] remote__track--armed" : ""}`}
      type="button"
      data-testid="remote-track"
      data-slot={patch.slot}
      data-armed={armed ? "true" : "false"}
      aria-label={label}
      aria-pressed={armed}
      onClick={
        onSelect === undefined
          ? undefined
          : () => {
              onSelect(patch.slot);
            }
      }
    >
      <span className="text-[var(--remote-muted)] [font-family:var(--ih-font)] text-[11px] [font-variant-numeric:tabular-nums] tracking-[0.06em] [.remote\_\_track--armed_&]:text-[var(--ab-orange-bright)] [.remote[data-contrast=high]_&]:text-[#ffffff] [.remote[data-contrast=high]_.remote\_\_track--armed_&]:text-[var(--ab-orange-bright)] remote__track-index">
        {pad2(index + 1)}
      </span>
      <span className="overflow-hidden w-[100%] text-[var(--ab-text-bright)] text-[clamp(17px,_4.2vw,_24px)] font-semibold leading-[1.1] text-ellipsis whitespace-nowrap [.remote\_\_track--armed_&]:text-[var(--ab-orange-bright)] [.remote[data-contrast=high]_&]:text-[#ffffff] [.remote[data-contrast=high]_.remote\_\_track--armed_&]:text-[var(--ab-orange-bright)] remote__track-name">
        {patch.name}
      </span>
      {patch.instrumentName === patch.name ? null : (
        <span className="overflow-hidden w-[100%] text-[var(--remote-muted)] text-[11px] leading-[1.2] text-ellipsis whitespace-nowrap [.remote[data-contrast=high]_&]:text-[#ffffff] remote__track-sub">
          {patch.instrumentName}
        </span>
      )}
    </button>
  );
}
