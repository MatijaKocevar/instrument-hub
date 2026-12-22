import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../../api/arrangement";
import type { ControlArrangementMidiClip } from "../../../api/client";
import { loopPatchFor, parseNumericField } from "../utils/clip-fields";
import { formatBarBeat } from "../utils/tick-labels";
import type { TimeSignature } from "../utils/timeline-model";
import { useSyncedDraft } from "../hooks/use-synced-draft";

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
      className="flex flex-col gap-[6px] min-w-[0] clip-inspector__fields pt-[7px] [border-top:1px_solid_var(--ih-border)] clip-inspector__fields--type"
      data-testid="clip-inspector-midi"
    >
      <div className="flex flex-col gap-[2px] min-w-[0] clip-field flex-row items-center gap-[6px] clip-field--row">
        <label className="inline-flex items-center gap-[5px] cursor-pointer clip-field__checkbox">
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
          <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
            Loop
          </span>
        </label>
        <span
          className="overflow-hidden text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-ellipsis whitespace-nowrap clip-field__hint"
          data-testid="clip-inspector-loop-state"
        >
          {loopEnabled ? "Looping source" : "Plays once"}
        </span>
      </div>

      <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[6px] clip-field-grid">
        <label className="flex flex-col gap-[2px] min-w-[0] clip-field">
          <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
            Loop start (ticks)
          </span>
          <input
            className="min-w-[0] h-[25px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[11px] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed clip-field__input"
            data-testid="clip-inspector-loop-start"
            type="number"
            value={0}
            readOnly
            disabled
          />
          <span className="overflow-hidden text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-ellipsis whitespace-nowrap clip-field__hint">
            0 · source start
          </span>
        </label>

        <label className="flex flex-col gap-[2px] min-w-[0] clip-field">
          <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
            Loop end (ticks)
          </span>
          <input
            className="min-w-[0] h-[25px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[11px] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed clip-field__input"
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
          <span className="overflow-hidden text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-ellipsis whitespace-nowrap clip-field__hint">
            {loopEnabled
              ? `${formatBarBeat(0, ppq, timeSignature)} – ${formatBarBeat(loopEnd, ppq, timeSignature)}`
              : "Enable loop to edit"}
          </span>
        </label>
      </div>

      <p
        className="m-[0] text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] leading-[1.35] [overflow-wrap:anywhere] clip-inspector__meta"
        data-testid="clip-inspector-midi-meta"
      >
        {String(clip.notes.length)} notes · {String(clip.sustain.length)}{" "}
        sustain events
      </p>

      {error.length > 0 ? (
        <p
          className="m-[0] p-[4px_6px] [border:1px_solid_rgb(217_97_97_/_55%)] rounded-[4px] [background:var(--ih-danger-soft)] text-[var(--ih-danger-text)] text-[10px] leading-[1.35] clip-inspector__error"
          role="alert"
          data-testid="clip-inspector-midi-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
