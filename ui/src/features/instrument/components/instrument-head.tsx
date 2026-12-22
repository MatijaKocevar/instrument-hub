import type { ReactElement } from "react";

import type { ControlPatch, ControlTrack } from "../../../api/client";
import { InlineRenameInput, useInlineRename } from "../../rename";
import { latencyReadout } from "../utils/latency-readout";

interface InstrumentHeadProps {
  readonly patch: ControlPatch;
  readonly armed: boolean;
  readonly following: boolean;
  readonly track: ControlTrack | null;
  readonly onRenameTrack?: (index: number, name: string) => void;
}

export function InstrumentHead({
  patch,
  armed,
  following,
  track,
  onRenameTrack,
}: InstrumentHeadProps): ReactElement {
  const name = track?.name ?? patch.name;
  const canRename = track !== null && onRenameTrack !== undefined;
  const rename = useInlineRename(name, (next) => {
    if (track !== null) onRenameTrack?.(track.index, next);
  });

  return (
    <header className="flex flex-col gap-[2px] pb-[var(--ih-space-2)] [border-bottom:1px_solid_var(--ih-border)] [.stage\_\_instrument_&]:flex [.stage\_\_instrument_&]:flex-row [.stage\_\_instrument_&]:flex-wrap [.stage\_\_instrument_&]:items-center [.stage\_\_instrument_&]:gap-[4px_var(--ih-space-2)] [.stage\_\_instrument_&]:pb-[var(--ih-space-1)] instrument__head">
      <p className="m-[0] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase [.stage\_\_instrument_&]:hidden instrument__eyebrow">
        Instrument · {patch.familyName}
      </p>

      {rename.editing ? (
        <InlineRenameInput
          className="flex m-[0] instrument__title-rename"
          inputClassName="w-[100%] min-w-[0] p-[1px_4px] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font-family:inherit] text-[20px] font-semibold leading-[1.2] [&:focus]:[border-color:var(--ih-accent)] [&:focus]:outline-none instrument__title-input"
          testId="instrument-rename-input"
          value={rename.draft}
          ariaLabel={`Track name for ${name}`}
          onValueChange={rename.setDraft}
          onSave={rename.save}
          onCancel={rename.cancel}
        />
      ) : (
        <h2
          className={`m-[0] text-[var(--ih-text-bright)] text-[20px] font-semibold leading-[1.2] [.stage\\_\\_instrument_&]:text-[17px] [.stage\\_\\_instrument_&]:leading-[1.2] instrument__title${canRename ? " cursor-text select-none instrument__title--editable" : ""}`}
          data-testid="instrument-name"
          title={canRename ? `${name} · double-click to rename` : name}
          onDoubleClick={
            canRename
              ? (event) => {
                  event.preventDefault();
                  rename.start();
                }
              : undefined
          }
        >
          {name}
        </h2>
      )}

      <div className="flex flex-wrap items-center gap-[2px_var(--ih-space-2)] mt-[2px] [.stage\_\_instrument_&]:flex [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:items-center [.stage\_\_instrument_&]:gap-[var(--ih-space-2)] [.stage\_\_instrument_&]:min-w-[0] [.stage\_\_instrument_&]:mt-[0] instrument__head-meta">
        <p className="m-[0] text-[var(--ih-muted)] text-[13px] [.stage\_\_instrument_&]:overflow-hidden [.stage\_\_instrument_&]:text-[12px] [.stage\_\_instrument_&]:text-ellipsis [.stage\_\_instrument_&]:whitespace-nowrap instrument__lede">
          {patch.familyName} · slot {String(patch.slot + 1).padStart(2, "0")}
          {armed ? " · armed" : " · not armed"}
          {following ? " · following the controller" : " · pinned selection"}
        </p>

        <div className="flex flex-wrap items-center gap-[var(--ih-space-1)] mt-[2px] [.instrument\_\_head-meta_&]:mt-[0] [.instrument\_\_head-meta_&]:ml-[auto] instrument__badges">
          <span
            className="inline-flex items-center gap-[3px] p-[1px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-text)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] tracking-[0.02em] uppercase whitespace-nowrap instrument__badge [&[data-warm-state=active]]:[border-color:var(--ih-success)] [&[data-warm-state=active]]:text-[var(--ih-success)] [&[data-warm-state=warming]]:[border-color:var(--ih-warning)] [&[data-warm-state=warming]]:text-[var(--ih-warning)] [&[data-warm-state=cold]]:[border-color:var(--ih-border-strong)] [&[data-warm-state=cold]]:text-[var(--ih-muted)] instrument__badge--warm"
            data-testid="instrument-warm-state"
            data-warm={patch.warm ? "true" : "false"}
            data-warm-state={patch.warmState}
          >
            {patch.warmState}
          </span>
          <span
            className="inline-flex items-center gap-[3px] p-[1px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-text)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] tracking-[0.02em] uppercase whitespace-nowrap instrument__badge instrument__badge--latency"
            data-testid="instrument-latency"
            data-latency-samples={patch.latencySamples}
            data-latency-ms={patch.latencyMs.toFixed(3)}
          >
            {latencyReadout(patch.latencySamples, patch.latencyMs)}
          </span>
        </div>
      </div>
    </header>
  );
}
