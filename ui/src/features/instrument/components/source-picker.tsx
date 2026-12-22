import { useState, type ReactElement } from "react";

import type {
  ControlAudioChannel,
  ControlPatch,
  ControlPatchSourceRequest,
  ControlPlugin,
} from "../../../api/client";
import { instrumentPlugins } from "../utils/selection";
import {
  sourceRequestForAudioInput,
  sourceRequestForEmpty,
  sourceRequestForInitTone,
  sourceRequestForPlugin,
} from "../utils/source";
import { useDismissableDetails } from "../hooks/use-dismissable-details";

const fallbackInputs: readonly ControlAudioChannel[] = [
  { index: 0, name: "channel 1", active: true },
  { index: 1, name: "channel 2", active: true },
];

interface SourcePickerProps {
  readonly patch: ControlPatch;
  readonly plugins?: readonly ControlPlugin[] | null;
  readonly pluginsUnavailable?: boolean;
  readonly audioInputs?: readonly ControlAudioChannel[] | null;
  readonly sourceBusy?: boolean;
  readonly onSourceChange?: (
    slot: number,
    source: ControlPatchSourceRequest,
  ) => void;
}

export function SourcePicker({
  patch,
  plugins,
  pluginsUnavailable = false,
  audioInputs = null,
  sourceBusy,
  onSourceChange,
}: SourcePickerProps): ReactElement {
  const [selection, setSelection] = useState("");
  const detailsRef = useDismissableDetails<HTMLDetailsElement>();
  const assignable = instrumentPlugins(plugins ?? []);
  const inputs =
    audioInputs === null
      ? fallbackInputs
      : audioInputs.filter((channel) => channel.active);

  const choose = (): void => {
    if (selection === "empty") {
      onSourceChange?.(patch.slot, sourceRequestForEmpty());
      return;
    }

    if (selection === "init-tone") {
      onSourceChange?.(patch.slot, sourceRequestForInitTone());
      return;
    }

    if (selection.startsWith("audio-input:")) {
      const channel = Number(selection.slice("audio-input:".length));

      if (Number.isInteger(channel) && channel >= 0) {
        onSourceChange?.(patch.slot, sourceRequestForAudioInput(channel));
      }

      return;
    }

    const plugin = assignable.find((candidate) => candidate.path === selection);

    if (plugin !== undefined)
      onSourceChange?.(patch.slot, sourceRequestForPlugin(plugin));
  };

  const closePicker = (): void => {
    if (detailsRef.current !== null) detailsRef.current.open = false;
  };

  return (
    <details
      className="[border-top:1px_solid_var(--ih-border)] pt-[var(--ih-space-1)] [.stage\_\_instrument_.instrument\_\_source-card_&]:relative [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-none [.stage\_\_instrument_.instrument\_\_source-card_&]:p-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:[border:0] instrument__details"
      data-testid="source-change"
      ref={detailsRef}
    >
      <summary className="min-h-[36px] flex items-center cursor-pointer text-[var(--ih-accent-bright)] text-[13px] [touch-action:manipulation] [&:hover]:text-[var(--ih-accent)] [.stage\_\_instrument_.instrument\_\_source-card_&]:min-h-[34px] [.stage\_\_instrument_.instrument\_\_source-card_&]:p-[2px_8px] [.stage\_\_instrument_.instrument\_\_source-card_&]:[border:1px_solid_var(--ih-border)] [.stage\_\_instrument_.instrument\_\_source-card_&]:rounded-[var(--ih-radius-sm)] [.stage\_\_instrument_.instrument\_\_source-card_&]:[background:var(--ih-panel-raised)] [.stage\_\_instrument_.instrument\_\_source-card_&]:text-[var(--ih-accent-bright)] [.stage\_\_instrument_.instrument\_\_source-card_&]:text-[12px] [.stage\_\_instrument_.instrument\_\_source-card_&]:whitespace-nowrap instrument__summary">
        Change source
      </summary>
      <div className="flex flex-col gap-[var(--ih-space-2)] pt-[var(--ih-space-1)] [.stage\_\_instrument_.instrument\_\_source-card_&]:absolute [.stage\_\_instrument_.instrument\_\_source-card_&]:top-[calc(100%_+_6px)] [.stage\_\_instrument_.instrument\_\_source-card_&]:right-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:z-[20] [.stage\_\_instrument_.instrument\_\_source-card_&]:w-[22rem] [.stage\_\_instrument_.instrument\_\_source-card_&]:max-w-[min(22rem,_80vw)] [.stage\_\_instrument_.instrument\_\_source-card_&]:p-[var(--ih-space-2)] [.stage\_\_instrument_.instrument\_\_source-card_&]:[border:1px_solid_var(--ih-border-strong)] [.stage\_\_instrument_.instrument\_\_source-card_&]:rounded-[var(--ih-radius)] [.stage\_\_instrument_.instrument\_\_source-card_&]:[background:var(--ih-panel-raised)] [.stage\_\_instrument_.instrument\_\_source-card_&]:shadow-[var(--ih-popover-shadow)] instrument__picker">
        <label
          className="grid grid-cols-[64px_minmax(0,_1fr)_72px] items-center gap-[var(--ih-space-2)] [.instrument\_\_picker_&]:grid-cols-[128px_minmax(0,_1fr)] max-[720px]:grid-cols-[56px_minmax(0,_1fr)] instrument__field"
          htmlFor="instrument-source-select"
        >
          <span className="text-[var(--ih-muted)] text-[13px] [.instrument\_\_add_&]:text-[13px] instrument__field-label">
            Installed source
          </span>
          <select
            id="instrument-source-select"
            className="w-[100%] min-h-[44px] p-[4px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-inset)] text-[var(--ih-text)] [font:inherit] text-[13px] [&:focus-visible]:[border-color:var(--ih-accent)] [.instrument\_\_add_&]:min-h-[40px] instrument__select"
            data-testid="source-select"
            value={selection}
            onChange={(event) => {
              setSelection(event.currentTarget.value);
            }}
          >
            <option value="">Choose a source…</option>
            <option value="empty">Unassigned (silent)</option>
            <option value="init-tone">Built-in tone</option>
            {inputs.map((channel) => (
              <option
                key={channel.index}
                value={`audio-input:${String(channel.index)}`}
              >
                Live audio input · Input {String(channel.index + 1)}
              </option>
            ))}
            {inputs.length === 0 ? (
              <option value="audio-none" disabled>
                No active audio inputs
              </option>
            ) : null}
            {assignable.map((plugin) => (
              <option key={plugin.id} value={plugin.path}>
                {plugin.name} · {plugin.vendor}
              </option>
            ))}
          </select>
        </label>

        <button
          className="min-h-[44px] min-w-[44px] p-[4px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed inline-flex items-center justify-center gap-[var(--ih-space-1)] [.instrument\_\_add_&]:w-[100%] [.stage\_\_instrument_.instrument\_\_source-card_&]:min-h-[34px] [.stage\_\_instrument_.instrument\_\_source-card_&]:p-[2px_8px] [.stage\_\_instrument_.instrument\_\_source-card_&]:text-[12px] instrument__button"
          type="button"
          data-testid="source-apply"
          data-busy={sourceBusy === true ? "true" : "false"}
          disabled={
            selection.length === 0 ||
            sourceBusy === true ||
            onSourceChange === undefined
          }
          onClick={() => {
            choose();
            closePicker();
          }}
        >
          Apply source
        </button>

        {assignable.length === 0 ? (
          <p
            className="[.instrument\_\_source-card_&]:max-w-[48rem] [.instrument\_\_source-actions_&]:text-[12px] m-[0] text-[var(--ih-muted)] text-[13px] leading-[1.4] [.stage\_\_instrument_.instrument\_\_source-card_&]:hidden instrument__field-hint"
            data-testid="source-empty"
          >
            {pluginsUnavailable
              ? "Plug-in list unavailable."
              : "No instrument plug-ins are installed."}
          </p>
        ) : null}
      </div>
    </details>
  );
}
