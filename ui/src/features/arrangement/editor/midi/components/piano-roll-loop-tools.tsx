import type { ReactElement } from "react";

import type { ControlArrangementMidiClip } from "../../../../../api/client";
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
      className="inline-flex items-center gap-[4px] min-w-[0] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] midi-piano-roll__tool-group"
      role="group"
      aria-label="Clip loop"
    >
      <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.06em] uppercase whitespace-nowrap midi-piano-roll__tool-label">
        Loop
      </span>
      <label className="inline-flex items-center gap-[3px] text-[var(--ih-text)] text-[10px] whitespace-nowrap cursor-pointer [&_input]:w-[13px] [&_input]:h-[13px] [&_input]:m-[0] [&_input]:[accent-color:var(--ih-accent)] [&_input:disabled]:cursor-not-allowed midi-piano-roll__check">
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
        className="min-w-[0] h-[23px] p-[1px_4px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel)] text-[var(--ih-text-bright)] [font:inherit] text-[10px] w-[66px] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed midi-piano-roll__number"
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
      <span className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] whitespace-nowrap max-[900px]:hidden midi-piano-roll__tool-hint">
        / {String(clip.lengthTicks)} ticks
      </span>
    </div>
  );
}
