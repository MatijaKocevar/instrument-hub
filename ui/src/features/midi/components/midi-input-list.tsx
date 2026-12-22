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
        className="min-h-[5rem] grid [place-items:center] m-[0] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[var(--ih-muted)] text-[13px] midi__empty"
        data-testid="midi-empty"
      >
        No MIDI inputs were found. Connect a controller and reload.
      </p>
    );
  }

  return (
    <ul
      className="grid gap-[2px] m-[0] p-[0] [list-style:none] midi__inputs"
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
