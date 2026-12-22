import type { ReactElement } from "react";

import type {
  ControlMidiInputUpdate,
  ControlMidiState,
} from "../../api/client";
import { MidiInputList } from "./components/midi-input-list";
import { MidiPanelSkeleton } from "./components/midi-panel-skeleton";
import { MidiUnavailable } from "./components/midi-unavailable";
import { midiInputSummary, midiLaunchpadSummary } from "./utils/model";
import { useMidiLearnPolling } from "./hooks/use-midi-learn-polling";

export interface MidiPanelProps {
  readonly midi: ControlMidiState | null;
  readonly unavailable?: boolean;
  readonly busy?: boolean;
  readonly loading?: boolean;
  readonly onChangeInput?:
    ((patch: ControlMidiInputUpdate) => void) | undefined;
  readonly onRefreshMidi?: (() => void) | undefined;
}

export function MidiPanel({
  midi,
  unavailable = false,
  busy = false,
  loading = false,
  onChangeInput,
  onRefreshMidi,
}: MidiPanelProps): ReactElement {
  const learning = midi?.inputs.some((input) => input.learnActive) ?? false;

  useMidiLearnPolling(learning, onRefreshMidi);

  if (loading || midi === null) {
    if (unavailable) return <MidiUnavailable onRetry={onRefreshMidi} />;

    return <MidiPanelSkeleton />;
  }

  const enabled = midi.inputs.filter((input) => input.enabled).length;

  return (
    <section
      className="flex flex-col gap-[var(--ih-space-3)] p-[0] [border:0] rounded-[0] [background:transparent] text-[var(--ih-text)] midi"
      aria-label="MIDI inputs"
      aria-busy={busy}
      data-testid="midi-panel"
      data-input-count={midi.inputs.length}
      data-enabled-count={enabled}
    >
      <header className="flex flex-wrap items-start justify-between gap-[var(--ih-space-2)] pb-[var(--ih-space-3)] [border-bottom:1px_solid_var(--ih-border)] midi__head">
        <div>
          <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase midi__eyebrow">
            Controllers
          </p>
          <h2 className="m-[0] text-[var(--ih-text-bright)] text-[18px] font-semibold midi__title">
            MIDI
          </h2>
          <p className="m-[var(--ih-space-1)_0_0] max-w-[42rem] text-[var(--ih-muted)] text-[13px] leading-[1.45] midi__lede">
            Any keyboard plays the armed slot. Switch a controller to Pad grid
            to map its notes onto the 8×8 grid; only the Launchpad drives LEDs.
          </p>
        </div>
        <span
          className="[border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[2px_6px] [background:var(--ih-panel)] text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[11px] whitespace-nowrap midi__summary"
          data-testid="midi-summary"
        >
          {midiInputSummary(midi.inputs)} · {midiLaunchpadSummary(midi.inputs)}
        </span>
      </header>

      <MidiInputList
        inputs={midi.inputs}
        busy={busy}
        onChange={onChangeInput}
      />
    </section>
  );
}
