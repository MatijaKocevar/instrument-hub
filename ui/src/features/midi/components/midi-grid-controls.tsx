import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import type {
  ControlMidiInput,
  ControlMidiInputUpdate,
} from "../../../api/client";
import { AbButton, AbInput } from "../../../ui";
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
      className="col-[1_/_-1] mt-[2px] flex flex-wrap items-center gap-[4px_6px] border-t border-[var(--ab-line)] pt-[5px] midi__grid"
      data-testid="midi-grid-controls"
      data-id={input.id}
      data-learn-active={learning ? "true" : "false"}
    >
      <label className="inline-flex items-center gap-[5px] text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] midi__grid-field">
        <span>Note base</span>
        <AbInput
          className="w-[4.4rem] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums]"
          type="number"
          min={0}
          max={midiGridPadCount}
          step={1}
          value={base}
          disabled={busy || learning}
          data-testid="midi-grid-base"
          data-help="Set the lowest MIDI note for pad 0, or leave blank to use learned notes."
          onChange={(event) => {
            setBase(event.currentTarget.value);
          }}
        />
      </label>

      <AbButton
        data-testid="midi-grid-base-apply"
        data-help="Apply this note base to the pad grid."
        disabled={busy || learning || !valid || onChange === undefined}
        onClick={() => {
          onChange?.({
            id: input.id,
            noteBase: base.trim().length === 0 ? -1 : parsed,
          });
        }}
      >
        Apply
      </AbButton>

      <AbButton
        variant={learning ? "active" : "default"}
        className="midi__mini midi__mini--accent"
        data-testid="midi-grid-learn"
        data-active={learning ? "true" : "false"}
        data-help={
          learning
            ? "Stop learning pad notes and keep the notes learned so far."
            : "Learn 64 pad notes by pressing the pads from bottom-left to top-right."
        }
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
      </AbButton>

      <span
        className="text-[9px] text-[var(--ab-orange-bright)] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] midi__grid-status"
        data-testid="midi-grid-status"
        data-learned={input.learnedNotes}
      >
        {midiGridLabel(input)}
      </span>

      {learning ? (
        <span
          className="basis-full text-[9px] text-[var(--ab-muted)] midi__grid-hint"
          data-testid="midi-grid-hint"
        >
          Press the 64 pads from bottom-left to top-right.
        </span>
      ) : null}
    </div>
  );
}
