import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import type {
  ControlMidiInput,
  ControlMidiInputUpdate,
} from "../../../api/client";
import { midiGridLabel, midiGridPadCount } from "../utils/model";

interface MidiGridControlsProps {
  readonly input: ControlMidiInput;
  readonly busy: boolean;
  readonly onChange?: ((patch: ControlMidiInputUpdate) => void) | undefined;
}

export function MidiGridControls({
  input,
  busy,
  onChange,
}: MidiGridControlsProps): ReactElement {
  const [base, setBase] = useState(
    input.noteBase >= 0 ? String(input.noteBase) : "",
  );

  useEffect(() => {
    setBase(input.noteBase >= 0 ? String(input.noteBase) : "");
  }, [input.id, input.noteBase, input.learnedNotes]);

  const parsed = Number.parseInt(base, 10);
  const valid =
    base.trim().length === 0 ||
    (Number.isInteger(parsed) && parsed >= 0 && parsed <= midiGridPadCount);

  const learning = input.learnActive;

  return (
    <div
      className="col-[1_/_-1] flex flex-wrap items-center gap-[var(--ih-space-1)_var(--ih-space-2)] mt-[1px] pt-[var(--ih-space-1)] [border-top:1px_solid_var(--ih-border)] midi__grid"
      data-testid="midi-grid-controls"
      data-id={input.id}
      data-learn-active={learning ? "true" : "false"}
    >
      <label className="inline-flex items-center gap-[var(--ih-space-1)] text-[var(--ih-muted)] text-[11px] [&_input]:w-[4.4rem] [&_input]:min-h-[32px] [&_input]:[border:1px_solid_var(--ih-border)] [&_input]:rounded-[var(--ih-radius-sm)] [&_input]:p-[0_6px] [&_input]:[background:var(--ih-inset)] [&_input]:text-[var(--ih-text-bright)] [&_input]:[font:inherit] [&_input]:[font-family:var(--ih-mono)] [&_input]:text-[12px] [&_input:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&_input:focus-visible]:outline-offset-[1px] midi__grid-field">
        <span>Note base</span>
        <input
          type="number"
          min={0}
          max={midiGridPadCount}
          step={1}
          value={base}
          disabled={busy || learning}
          data-testid="midi-grid-base"
          onChange={(event) => {
            setBase(event.currentTarget.value);
          }}
        />
      </label>

      <button
        className="min-h-[32px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[0_8px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[12px] cursor-pointer [touch-action:manipulation] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.5] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] midi__mini"
        type="button"
        data-testid="midi-grid-base-apply"
        disabled={busy || learning || !valid || onChange === undefined}
        onClick={() => {
          onChange?.({
            id: input.id,
            noteBase: base.trim().length === 0 ? -1 : parsed,
          });
        }}
      >
        Apply
      </button>

      <button
        className="min-h-[32px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[0_8px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[12px] cursor-pointer [touch-action:manipulation] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.5] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] midi__mini [border-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] midi__mini--accent"
        type="button"
        data-testid="midi-grid-learn"
        data-active={learning ? "true" : "false"}
        disabled={busy || onChange === undefined}
        onClick={() => {
          onChange?.({
            id: input.id,
            learn: !learning,
          });
        }}
      >
        {learning
          ? "Cancel learn"
          : input.learnedNotes >= midiGridPadCount
            ? "Re-learn"
            : "Learn"}
      </button>

      <span
        className="text-[var(--ih-accent-bright)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] midi__grid-status"
        data-testid="midi-grid-status"
        data-learned={input.learnedNotes}
      >
        {midiGridLabel(input)}
      </span>

      {learning ? (
        <span
          className="basis-[100%] text-[var(--ih-muted)] text-[11px] midi__grid-hint"
          data-testid="midi-grid-hint"
        >
          Press the 64 pads from bottom-left to top-right.
        </span>
      ) : null}
    </div>
  );
}
