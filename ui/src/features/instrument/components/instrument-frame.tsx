import type { ReactElement, ReactNode } from "react";

import type { ControlPatch, ControlTrack } from "../../../api/client";
import { InstrumentHead } from "./instrument-head";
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
  track,
  onRenameTrack,
  children,
}: InstrumentFrameProps): ReactElement {
  if (patch === null && loading)
    return <InstrumentSkeleton following={following} />;

  if (patch === null) {
    return (
      <section
        className="[.app[data-route=instrument]_&]:flex-auto [.app[data-route=instrument]_&]:min-h-[0] flex flex-col gap-[var(--ih-space-3)] min-w-[0] min-h-[0] max-[900px]:[.app[data-route=instrument]_&]:flex-none [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:gap-[var(--ih-space-1)] [.stage\_\_instrument_&]:min-h-[0] [.stage\_\_instrument_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_&]:flex-none max-[900px]:[.stage\_\_instrument_&]:overflow-visible instrument instrument--empty"
        data-testid="instrument-page"
        data-slot={-1}
        data-following={following ? "true" : "false"}
        aria-busy="false"
      >
        <header className="flex flex-col gap-[2px] pb-[var(--ih-space-2)] [border-bottom:1px_solid_var(--ih-border)] [.stage\_\_instrument_&]:flex [.stage\_\_instrument_&]:flex-row [.stage\_\_instrument_&]:flex-wrap [.stage\_\_instrument_&]:items-center [.stage\_\_instrument_&]:gap-[4px_var(--ih-space-2)] [.stage\_\_instrument_&]:pb-[var(--ih-space-1)] instrument__head">
          <p className="m-[0] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase [.stage\_\_instrument_&]:hidden instrument__eyebrow">
            Instrument
          </p>
          <h2
            className="m-[0] text-[var(--ih-text-bright)] text-[20px] font-semibold leading-[1.2] [.stage\_\_instrument_&]:text-[17px] [.stage\_\_instrument_&]:leading-[1.2] instrument__title"
            data-testid="instrument-name"
          >
            No patch selected
          </h2>
          <p className="m-[0] text-[var(--ih-muted)] text-[13px] [.stage\_\_instrument_&]:overflow-hidden [.stage\_\_instrument_&]:text-[12px] [.stage\_\_instrument_&]:text-ellipsis [.stage\_\_instrument_&]:whitespace-nowrap instrument__lede">
            Select a track above, or press a pad on the Launchpad, to open its
            instrument.
          </p>
        </header>
      </section>
    );
  }

  const armed = patch.slot === armedSlot;

  return (
    <section
      className="[.app[data-route=instrument]_&]:flex-auto [.app[data-route=instrument]_&]:min-h-[0] flex flex-col gap-[var(--ih-space-3)] min-w-[0] min-h-[0] max-[900px]:[.app[data-route=instrument]_&]:flex-none [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:gap-[var(--ih-space-1)] [.stage\_\_instrument_&]:min-h-[0] [.stage\_\_instrument_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_&]:flex-none max-[900px]:[.stage\_\_instrument_&]:overflow-visible instrument"
      data-testid="instrument-page"
      data-slot={patch.slot}
      data-armed={armed ? "true" : "false"}
      data-following={following ? "true" : "false"}
      data-warm-state={patch.warmState}
      data-colour-index={patch.colorIndex}
    >
      <InstrumentHead
        patch={patch}
        armed={armed}
        following={following}
        track={track}
        {...(onRenameTrack !== undefined ? { onRenameTrack } : {})}
      />

      {children}
    </section>
  );
}
