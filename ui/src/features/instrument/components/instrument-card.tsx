import type { ReactElement, ReactNode } from "react";

import type {
  ControlAudioChannel,
  ControlPatch,
  ControlPatchSourceRequest,
  ControlPlugin,
  ControlTrack,
} from "../../../api/client";
import { InlineRenameInput, useInlineRename } from "../../rename";
import { latencyReadout } from "../utils/latency-readout";
import { sourceKindLabel } from "../utils/source";
import { SaveSoundAction } from "./save-sound-action";
import { SourceEditor } from "./source-editor";
import { SourcePicker } from "./source-picker";

interface InstrumentCardProps {
  readonly patch: ControlPatch;
  readonly armedSlot: number;
  readonly following: boolean;
  readonly track: ControlTrack | null;
  readonly sourceBusy?: boolean;
  readonly editorOpen?: boolean;
  readonly editorBusy?: boolean;
  readonly reloadBusy?: boolean;
  readonly captureBusy?: boolean;
  readonly plugins?: readonly ControlPlugin[] | null;
  readonly pluginsUnavailable?: boolean;
  readonly audioInputs?: readonly ControlAudioChannel[] | null;
  readonly extraControls?: ReactNode;
  readonly onSourceChange?: (
    slot: number,
    source: ControlPatchSourceRequest,
  ) => void;
  readonly onOpenEditor?: (slot: number) => void;
  readonly onReloadPlugin?: (slot: number) => void;
  readonly onCaptureState?: (slot: number) => void;
  readonly onRenameTrack?: (trackIndex: number, name: string) => void;
}

export function InstrumentCard({
  patch,
  armedSlot,
  following,
  track,
  sourceBusy = false,
  editorOpen = false,
  editorBusy = false,
  reloadBusy = false,
  captureBusy = false,
  plugins = null,
  pluginsUnavailable = false,
  audioInputs = null,
  extraControls,
  onSourceChange,
  onOpenEditor,
  onReloadPlugin,
  onCaptureState,
  onRenameTrack,
}: InstrumentCardProps): ReactElement {
  const armed = patch.slot === armedSlot;
  const name = track?.name ?? patch.name;
  const canRename = track !== null && onRenameTrack !== undefined;
  const rename = useInlineRename(name, (next) => {
    if (track !== null) onRenameTrack?.(track.index, next);
  });
  const hasError = patch.error !== undefined && patch.error.length > 0;

  return (
    <section
      className="flex flex-none w-[300px] h-full min-h-0 flex-col gap-[var(--ih-space-1)] p-[10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] shadow-[var(--ih-shadow)] max-[720px]:basis-[240px] max-[720px]:w-[240px]  instrument__instrument-card instrument__source-card"
      aria-label="Instrument"
      data-testid="instrument-source-card"
      data-slot={patch.slot}
      data-armed={armed ? "true" : "false"}
      data-following={following ? "true" : "false"}
      data-warm-state={patch.warmState}
      data-colour-index={patch.colorIndex}
    >
      <div className="flex items-center gap-[var(--ih-space-1)] min-w-[0]">
        <span className="[font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] text-[var(--ih-muted)] text-[12px]">
          INST
        </span>
        {rename.editing ? (
          <InlineRenameInput
            className="flex flex-[1] min-w-[0] m-[0] instrument__title-rename"
            inputClassName="w-[100%] min-w-[0] p-[1px_4px] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font-family:inherit] text-[14px] font-semibold leading-[1.2] [&:focus]:[border-color:var(--ih-accent)] [&:focus]:outline-none instrument__title-input"
            testId="instrument-rename-input"
            value={rename.draft}
            ariaLabel={`Track name for ${name}`}
            onValueChange={rename.setDraft}
            onSave={rename.save}
            onCancel={rename.cancel}
          />
        ) : (
          <h3
            className={`m-[0] min-w-[0] overflow-hidden text-[var(--ih-text-bright)] text-[14px] font-semibold leading-[1.2] text-ellipsis whitespace-nowrap instrument__title${canRename ? " cursor-text select-none instrument__title--editable" : ""}`}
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
          </h3>
        )}
        <span
          className="ml-[auto] inline-flex flex-none items-center gap-[3px] p-[1px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-text)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] tracking-[0.02em] uppercase whitespace-nowrap instrument__badge [&[data-warm-state=active]]:[border-color:var(--ih-success)] [&[data-warm-state=active]]:text-[var(--ih-success)] [&[data-warm-state=warming]]:[border-color:var(--ih-warning)] [&[data-warm-state=warming]]:text-[var(--ih-warning)] [&[data-warm-state=cold]]:[border-color:var(--ih-border-strong)] [&[data-warm-state=cold]]:text-[var(--ih-muted)] instrument__badge--warm"
          data-testid="instrument-warm-state"
          data-warm={patch.warm ? "true" : "false"}
          data-warm-state={patch.warmState}
        >
          {patch.warmState}
        </span>
      </div>

      <div
        className="flex flex-wrap items-baseline gap-[var(--ih-space-1)_var(--ih-space-2)] min-w-[0] instrument__source-summary"
        data-testid="instrument-source"
        data-kind={patch.instrument.kind}
        data-id={patch.instrument.id}
        data-name={patch.instrument.name}
      >
        <span className="min-w-[0] overflow-hidden text-[14px] text-[var(--ih-text-bright)] text-ellipsis whitespace-nowrap instrument__source-name">
          {patch.instrument.name}
        </span>
        <span className="flex-none text-[var(--ih-muted)] text-[11px] instrument__source-kind">
          {sourceKindLabel(patch.instrument.kind)}
        </span>
        <span
          className="ml-[auto] flex-none text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] instrument__badge--latency"
          data-testid="instrument-latency"
          data-latency-samples={patch.latencySamples}
          data-latency-ms={patch.latencyMs.toFixed(3)}
          title="Instrument latency"
        >
          {latencyReadout(patch.latencySamples, patch.latencyMs)}
        </span>
      </div>

      {hasError ? (
        <p
          className="m-[0] text-[var(--ih-danger)] text-[12px] leading-[1.35] [overflow-wrap:anywhere]"
          role="status"
          data-testid="instrument-error"
        >
          {patch.error}
        </p>
      ) : null}

      <SourcePicker
        patch={patch}
        plugins={plugins}
        pluginsUnavailable={pluginsUnavailable}
        audioInputs={audioInputs}
        sourceBusy={sourceBusy}
        {...(onSourceChange !== undefined ? { onSourceChange } : {})}
      />

      <div className="flex flex-col gap-[var(--ih-space-1)] instrument__source-actions">
        <SourceEditor
          patch={patch}
          editorOpen={editorOpen}
          editorBusy={editorBusy}
          {...(onOpenEditor !== undefined ? { onOpenEditor } : {})}
          {...(onReloadPlugin !== undefined
            ? {
                onReload: () => {
                  onReloadPlugin(patch.slot);
                },
              }
            : {})}
          reloadBusy={reloadBusy}
        />
        <SaveSoundAction
          patch={patch}
          captureBusy={captureBusy}
          {...(onCaptureState !== undefined ? { onCaptureState } : {})}
        />
      </div>

      {extraControls}

      <p className="m-[0] mt-[auto] text-[var(--ih-dim)] text-[11px] leading-[1.2]">
        slot {String(patch.slot + 1).padStart(2, "0")} ·{" "}
        {armed ? "armed" : "not armed"} ·{" "}
        {following ? "following" : "pinned"}
      </p>
    </section>
  );
}
