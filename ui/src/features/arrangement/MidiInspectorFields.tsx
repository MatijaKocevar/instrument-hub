import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../api/arrangement";
import type { ControlArrangementMidiClip } from "../../api/client";
import { loopPatchFor, parseNumericField } from "./model/clipFields";
import { formatBarBeat } from "./model/tickLabels";
import type { TimeSignature } from "./timelineModel";
import { useSyncedDraft } from "./useSyncedDraft";

interface MidiInspectorFieldsProps {
  readonly clip: ControlArrangementMidiClip;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly editingLocked: boolean;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
}

export function MidiInspectorFields({
  clip,
  ppq,
  timeSignature,
  editingLocked,
  onUpdateClip,
}: MidiInspectorFieldsProps): ReactElement {
  const loopEnabled = clip.loopLengthTicks !== undefined;
  const loopEnd = clip.loopLengthTicks ?? clip.lengthTicks;
  const [loopDraft, setLoopDraft] = useSyncedDraft(
    String(loopEnd),
    `${clip.id}:loop:${String(loopEnabled)}`,
  );
  const [error, setError] = useSyncedDraft("", `${clip.id}:midi-error`);

  const commitLoop = (nextEnabled: boolean): void => {
    if (editingLocked) return;

    if (!nextEnabled) {
      setError("");
      const result = loopPatchFor(clip, false, 0);

      if (result.patch !== null) void onUpdateClip(clip.id, result.patch);

      return;
    }

    const value = parseNumericField(loopDraft) ?? clip.lengthTicks;
    const result = loopPatchFor(clip, true, value);

    if (result.error !== null) {
      setError(result.error);
      return;
    }

    setError("");

    if (result.patch !== null) void onUpdateClip(clip.id, result.patch);
  };

  const commitLoopEnd = (): void => {
    if (editingLocked || !loopEnabled) return;

    const value = parseNumericField(loopDraft);

    if (value === null) {
      setError("Loop end must be a number of ticks");
      return;
    }

    const result = loopPatchFor(clip, true, value);

    if (result.error !== null) {
      setError(result.error);
      return;
    }

    setError("");

    if (result.patch !== null) void onUpdateClip(clip.id, result.patch);
  };

  return (
    <div
      className="clip-inspector__fields clip-inspector__fields--type"
      data-testid="clip-inspector-midi"
    >
      <div className="clip-field clip-field--row">
        <label className="clip-field__checkbox">
          <input
            type="checkbox"
            data-testid="clip-inspector-loop-enabled"
            checked={loopEnabled}
            disabled={editingLocked}
            onChange={(event) => {
              const next = event.currentTarget.checked;

              if (next) setLoopDraft(String(clip.lengthTicks));

              commitLoop(next);
            }}
          />
          <span className="clip-field__label">Loop</span>
        </label>
        <span
          className="clip-field__hint"
          data-testid="clip-inspector-loop-state"
        >
          {loopEnabled ? "Looping source" : "Plays once"}
        </span>
      </div>

      <div className="clip-field-grid">
        <label className="clip-field">
          <span className="clip-field__label">Loop start (ticks)</span>
          <input
            className="clip-field__input"
            data-testid="clip-inspector-loop-start"
            type="number"
            value={0}
            readOnly
            disabled
          />
          <span className="clip-field__hint">0 · source start</span>
        </label>

        <label className="clip-field">
          <span className="clip-field__label">Loop end (ticks)</span>
          <input
            className="clip-field__input"
            data-testid="clip-inspector-loop-end"
            type="number"
            min={1}
            max={clip.lengthTicks}
            step={1}
            value={loopDraft}
            disabled={editingLocked || !loopEnabled}
            onChange={(event) => {
              setLoopDraft(event.currentTarget.value);
            }}
            onBlur={commitLoopEnd}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
          />
          <span className="clip-field__hint">
            {loopEnabled
              ? `${formatBarBeat(0, ppq, timeSignature)} – ${formatBarBeat(loopEnd, ppq, timeSignature)}`
              : "Enable loop to edit"}
          </span>
        </label>
      </div>

      <p
        className="clip-inspector__meta"
        data-testid="clip-inspector-midi-meta"
      >
        {String(clip.notes.length)} notes · {String(clip.sustain.length)}{" "}
        sustain events
      </p>

      {error.length > 0 ? (
        <p
          className="clip-inspector__error"
          role="alert"
          data-testid="clip-inspector-midi-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
