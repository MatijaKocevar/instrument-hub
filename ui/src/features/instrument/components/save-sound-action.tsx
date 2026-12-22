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
      className="[.instrument\_\_source-actions_>&]:pl-[var(--ih-space-4)] [.instrument\_\_source-actions_>&]:[border-left:1px_solid_var(--ih-border)] [.instrument\_\_source-actions_&]:gap-[var(--ih-space-1)] [.instrument\_\_source-actions_&]:pt-[0] [.instrument\_\_source-actions_&]:[border-top:0] flex flex-col items-start gap-[var(--ih-space-1)] [border-top:1px_solid_var(--ih-border)] pt-[var(--ih-space-2)] max-[1200px]:[.instrument\_\_source-actions_>&]:pl-[0] max-[1200px]:[.instrument\_\_source-actions_>&]:[border-left:0] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-row [.stage\_\_instrument_.instrument\_\_source-card_&]:items-center [.stage\_\_instrument_.instrument\_\_source-card_&]:p-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:[border:0] instrument__save"
      data-testid="patch-state-save"
      data-slot={patch.slot}
      data-enabled={isPlugin ? "true" : "false"}
      data-busy={captureBusy === true ? "true" : "false"}
    >
      <button
        className="min-h-[44px] min-w-[44px] p-[4px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed inline-flex items-center justify-center gap-[var(--ih-space-1)] [.instrument\_\_add_&]:w-[100%] [.stage\_\_instrument_.instrument\_\_source-card_&]:min-h-[34px] [.stage\_\_instrument_.instrument\_\_source-card_&]:p-[2px_8px] [.stage\_\_instrument_.instrument\_\_source-card_&]:text-[12px] instrument__button [border-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] [&:hover:not(:disabled)]:[border-color:var(--ih-accent-bright)] [&:hover:not(:disabled)]:[background:var(--ih-accent-soft)] instrument__button--save"
        type="button"
        data-testid="source-save-state"
        data-slot={patch.slot}
        disabled={
          !isPlugin || captureBusy === true || onCaptureState === undefined
        }
        onClick={() => {
          onCaptureState?.(patch.slot);
        }}
      >
        {captureBusy === true ? (
          <Spinner label="Saving the running sound" />
        ) : null}
        {captureBusy === true ? "Saving…" : "Save sound to patch"}
      </button>

      <p
        className="[.instrument\_\_source-card_&]:max-w-[48rem] [.instrument\_\_source-actions_&]:text-[12px] m-[0] text-[var(--ih-muted)] text-[13px] leading-[1.4] [.stage\_\_instrument_.instrument\_\_source-card_&]:hidden instrument__field-hint"
        data-testid="source-save-hint"
      >
        {isPlugin
          ? "Captures the running sound into this patch."
          : "Only plug-in sources have a sound state to save."}
      </p>

      {captureBusy === true ? (
        <p
          className="[.instrument\_\_source-card_&]:max-w-[48rem] [.instrument\_\_source-actions_&]:text-[12px] m-[0] text-[var(--ih-muted)] text-[13px] leading-[1.4] [.stage\_\_instrument_.instrument\_\_source-card_&]:hidden instrument__field-hint"
          data-testid="source-save-busy"
          aria-busy="true"
        >
          Saving the running sound…
        </p>
      ) : null}
    </div>
  );
}
