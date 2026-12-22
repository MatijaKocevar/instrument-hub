import type { ReactElement, ReactNode } from "react";

import type { ControlPatch, ControlTrack } from "../../../api/client";
import { InstrumentSkeleton } from "./instrument-skeleton";

interface InstrumentFrameProps {
  readonly patch: ControlPatch | null;
  readonly armedSlot: number;
  readonly following: boolean;
  readonly loading: boolean;
  readonly track: ControlTrack | null;
  readonly onRenameTrack?: (index: number, name: string) => void;
  readonly children?: ReactNode;
}

export function InstrumentFrame({
  patch,
  armedSlot,
  following,
  loading,
  children,
}: InstrumentFrameProps): ReactElement {
  if (patch === null && loading)
    return <InstrumentSkeleton following={following} />;

  if (patch === null) {
    return (
      <section
        className="flex flex-auto flex-col gap-[var(--ih-space-2)] min-w-[0] min-h-[0] max-[900px]:flex-none [.stage\_\_instrument_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_&]:overflow-visible instrument instrument--empty"
        data-testid="instrument-page"
        data-slot={-1}
        data-following={following ? "true" : "false"}
        aria-busy="false"
      >
        <p
          className="m-[0] p-[12px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[13px] instrument__empty"
          data-testid="instrument-name"
        >
          No patch selected. Select a track above, or press a pad on the
          Launchpad, to open its instrument.
        </p>
      </section>
    );
  }

  return (
    <section
      className="flex flex-auto flex-col gap-[var(--ih-space-2)] min-w-[0] min-h-[0] max-[900px]:flex-none [.stage\_\_instrument_&]:min-h-[0] [.stage\_\_instrument_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_&]:overflow-visible instrument"
      data-testid="instrument-page"
      data-slot={patch.slot}
      data-armed={patch.slot === armedSlot ? "true" : "false"}
      data-following={following ? "true" : "false"}
      data-warm-state={patch.warmState}
      data-colour-index={patch.colorIndex}
    >
      {children}
    </section>
  );
}
