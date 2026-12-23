import type { ReactElement } from "react";

import type { ControlPatch } from "../../../api/client";
import { Spinner } from "../../loading";
import { isPluginSource } from "../utils/source";

interface SaveSoundActionProps {
  readonly patch: ControlPatch;
  readonly captureBusy?: boolean;
  readonly onCaptureState?: (slot: number) => void;
}

export function SaveSoundAction({
  patch,
  captureBusy,
  onCaptureState,
}: SaveSoundActionProps): ReactElement {
  const isPlugin = isPluginSource(patch);

  return (
    <div
      className="flex flex-none flex-col items-start gap-[3px] instrument__save"
      data-testid="patch-state-save"
      data-slot={patch.slot}
      data-enabled={isPlugin ? "true" : "false"}
      data-busy={captureBusy === true ? "true" : "false"}
    >
      <button
        className="inline-flex h-[22px] w-[100%] items-center justify-center gap-[3px] px-[5px] [border:1px_solid_var(--ab-orange)] [background:var(--ab-orange-soft)] text-[var(--ab-orange-bright)] [font:inherit] text-[10px] leading-none cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ab-orange-bright)] [&:hover:not(:disabled)]:[background:var(--ab-orange-soft)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed instrument__button instrument__button--save"
        type="button"
        data-testid="source-save-state"
        data-slot={patch.slot}
        data-help="Capture the running plug-in sound into this patch."
        title="Save sound to patch"
        disabled={
          !isPlugin || captureBusy === true || onCaptureState === undefined
        }
        onClick={() => {
          onCaptureState?.(patch.slot);
        }}
      >
        {captureBusy === true ? (
          <Spinner
            label="Saving the running sound"
            className="[&>span]:h-[10px] [&>span]:w-[10px]"
          />
        ) : null}
        {captureBusy === true ? "Saving…" : "Save sound to patch"}
      </button>

      <p
        className="m-[0] text-[var(--ab-muted)] text-[10px] leading-[1.35] [.stage\_\_instrument_.instrument\_\_source-card_&]:hidden instrument__field-hint"
        data-testid="source-save-hint"
      >
        {isPlugin
          ? "Captures the running sound into this patch."
          : "Only plug-in sources have a sound state to save."}
      </p>

      {captureBusy === true ? (
        <p
          className="m-[0] text-[var(--ab-muted)] text-[10px] leading-[1.35] [.stage\_\_instrument_.instrument\_\_source-card_&]:hidden instrument__field-hint"
          data-testid="source-save-busy"
          aria-busy="true"
        >
          Saving the running sound…
        </p>
      ) : null}
    </div>
  );
}
