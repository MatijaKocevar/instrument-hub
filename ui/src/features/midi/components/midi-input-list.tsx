import type { ReactElement } from "react";

import type {
  ControlMidiInput,
  ControlMidiInputUpdate,
} from "../../../api/client";
import { MidiInputRow } from "./midi-input-row";

interface MidiInputListProps {
  readonly inputs: readonly ControlMidiInput[];
  readonly busy: boolean;
  readonly onChange?: ((patch: ControlMidiInputUpdate) => void) | undefined;
}

export function MidiInputList({
  inputs,
  busy,
  onChange,
}: MidiInputListProps): ReactElement {
  if (inputs.length === 0) {
    return (
      <p
        className="m-0 grid min-h-[3rem] place-items-center border border-[var(--ab-line)] bg-[var(--ab-stage)] px-[8px] py-[8px] text-[10px] text-[var(--ab-muted)] midi__empty"
        data-testid="midi-empty"
      >
        No MIDI inputs were found. Connect a controller and reload.
      </p>
    );
  }

  return (
    <ul
      className="m-0 grid list-none gap-[2px] p-0 midi__inputs"
      data-testid="midi-inputs"
    >
      {inputs.map((input) => (
        <MidiInputRow
          key={input.id}
          input={input}
          busy={busy}
          onChange={onChange}
        />
      ))}
    </ul>
  );
}
