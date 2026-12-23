import type { ReactElement } from "react";

import type { ControlArrangementMidiClip } from "../../../../../api/client";
import { AB_INPUT, cx } from "../../../../../ui";
import { parseNumericField } from "../../../utils/clip-fields";
import { useSyncedDraft } from "../../../hooks/use-synced-draft";

interface PianoRollLoopToolsProps {
  readonly clip: ControlArrangementMidiClip;
  readonly loopEnabled: boolean;
  readonly loopLength: number;
  readonly editingLocked: boolean;
  readonly onSetLoopLength: (loopLengthTicks: number | null) => void;
  readonly onError: (message: string) => void;
}

export function PianoRollLoopTools({
  clip,
  loopEnabled,
  loopLength,
  editingLocked,
  onSetLoopLength,
  onError,
}: PianoRollLoopToolsProps): ReactElement {
  const [loopEndDraft, setLoopEndDraft] = useSyncedDraft(
    String(loopLength),
    `${clip.id}:pr-loop:${loopEnabled ? "on" : "off"}`,
  );

  const commitLoopEnd = (): void => {
    if (editingLocked || !loopEnabled) return;

    const value = parseNumericField(loopEndDraft);

    if (
      value === null ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > clip.lengthTicks
    ) {
      onError(
        `Loop end must be an integer between 1 and ${String(clip.lengthTicks)} ticks`,
      );
      setLoopEndDraft(String(loopLength));
      return;
    }

    onSetLoopLength(value);
  };

  return (
    <div
      className="inline-flex min-w-[0] items-center gap-[4px] border-r border-[var(--ab-line)] pr-[6px] last:border-r-0 last:pr-0 midi-piano-roll__tool-group"
      role="group"
      aria-label="Clip loop"
    >
      <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] whitespace-nowrap midi-piano-roll__tool-label">
        Loop
      </span>
      <label className="inline-flex items-center gap-[3px] text-[10px] text-[var(--ab-text)] whitespace-nowrap cursor-pointer [&_input]:m-0 [&_input]:h-[12px] [&_input]:w-[12px] [&_input]:[accent-color:var(--ab-orange)] [&_input:disabled]:cursor-not-allowed midi-piano-roll__check">
        <input
          type="checkbox"
          data-testid="piano-roll-loop-toggle"
          data-help="Loop MIDI clip playback over the loop length."
          checked={loopEnabled}
          disabled={editingLocked}
          onChange={(event) => {
            onSetLoopLength(
              event.currentTarget.checked ? clip.lengthTicks : null,
            );
          }}
        />
        <span>{loopEnabled ? "On" : "Off"}</span>
      </label>
      <input
        className={cx(
          AB_INPUT,
          "w-[62px] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] midi-piano-roll__number",
        )}
        data-testid="piano-roll-loop-end"
        data-help="Loop end position in ticks, from 1 up to the clip length."
        type="number"
        aria-label="Loop end in ticks"
        min={1}
        max={clip.lengthTicks}
        step={1}
        value={loopEndDraft}
        disabled={editingLocked || !loopEnabled}
        onChange={(event) => {
          setLoopEndDraft(event.currentTarget.value);
        }}
        onBlur={commitLoopEnd}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          } else if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            setLoopEndDraft(String(loopLength));
            event.currentTarget.blur();
          }
        }}
      />
      <span className="text-[9px] text-[var(--ab-dim)] [font-family:var(--ih-mono)] whitespace-nowrap max-[900px]:hidden midi-piano-roll__tool-hint">
        / {String(clip.lengthTicks)} ticks
      </span>
    </div>
  );
}
