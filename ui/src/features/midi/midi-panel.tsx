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
      className="flex min-w-0 flex-col gap-[8px] bg-[var(--ab-row)] p-0 text-[var(--ab-text)] midi"
      aria-label="MIDI inputs"
      aria-busy={busy}
      data-testid="midi-panel"
      data-input-count={midi.inputs.length}
      data-enabled-count={enabled}
    >
      <header className="flex flex-wrap items-center justify-between gap-[6px_8px] border-b border-[var(--ab-line)] pb-[6px] midi__head">
        <div>
          <p className="m-0 mb-[1px] text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--ab-muted)] midi__eyebrow">
            Controllers
          </p>
          <h2 className="m-0 text-[13px] font-bold leading-[1.2] text-[var(--ab-text-bright)] midi__title">
            MIDI
          </h2>
          <p className="m-0 mt-[2px] max-w-[52rem] text-[10px] leading-[1.4] text-[var(--ab-muted)] midi__lede">
            Any keyboard plays the armed slot. Switch a controller to Pad grid
            to map its notes onto the 8×8 grid; only the Launchpad drives LEDs.
          </p>
        </div>
        <span
          className="inline-flex h-[20px] items-center border border-[var(--ab-line)] bg-[var(--ab-stage)] px-[6px] text-[10px] text-[var(--ab-muted)] [font-family:var(--ih-mono)] whitespace-nowrap midi__summary"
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
