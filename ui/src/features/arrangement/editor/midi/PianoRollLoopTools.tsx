import type { ReactElement } from "react";

import type { ControlArrangementMidiClip } from "../../../../api/client";
import { parseNumericField } from "../../model/clipFields";
import { useSyncedDraft } from "../../useSyncedDraft";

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
      className="midi-piano-roll__tool-group"
      role="group"
      aria-label="Clip loop"
    >
      <span className="midi-piano-roll__tool-label">Loop</span>
      <label className="midi-piano-roll__check">
        <input
          type="checkbox"
          data-testid="piano-roll-loop-toggle"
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
        className="midi-piano-roll__number"
        data-testid="piano-roll-loop-end"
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
      <span className="midi-piano-roll__tool-hint">
        / {String(clip.lengthTicks)} ticks
      </span>
    </div>
  );
}
