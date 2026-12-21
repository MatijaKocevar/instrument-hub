import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../api/arrangement";
import type { ControlArrangementAudioClip } from "../../api/client";
import {
  fadesPatchFor,
  gainPatchFor,
  parseNumericField,
} from "./model/clipFields";
import { formatTickLength } from "./model/tickLabels";
import type { TimeSignature } from "./timelineModel";
import { useSyncedDraft } from "./useSyncedDraft";

interface AudioInspectorFieldsProps {
  readonly clip: ControlArrangementAudioClip;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly editingLocked: boolean;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
}

export function AudioInspectorFields({
  clip,
  ppq,
  timeSignature,
  editingLocked,
  onUpdateClip,
}: AudioInspectorFieldsProps): ReactElement {
  const [gainDraft, setGainDraft] = useSyncedDraft(
    String(clip.gainDb),
    `${clip.id}:gain`,
  );
  const [fadeInDraft, setFadeInDraft] = useSyncedDraft(
    String(clip.fadeInTicks),
    `${clip.id}:fade-in`,
  );
  const [fadeOutDraft, setFadeOutDraft] = useSyncedDraft(
    String(clip.fadeOutTicks),
    `${clip.id}:fade-out`,
  );
  const [error, setError] = useSyncedDraft("", `${clip.id}:audio-error`);

  const commitGain = (): void => {
    if (editingLocked) return;

    const value = parseNumericField(gainDraft);

    if (value === null) {
      setError("Gain must be a number in dB");
      return;
    }

    const result = gainPatchFor(clip, value);

    if (result.error !== null) {
      setError(result.error);
      return;
    }

    setError("");

    if (result.patch !== null) void onUpdateClip(clip.id, result.patch);
  };

  const commitFades = (): void => {
    if (editingLocked) return;

    const fadeIn = parseNumericField(fadeInDraft);
    const fadeOut = parseNumericField(fadeOutDraft);

    if (fadeIn === null || fadeOut === null) {
      setError("Fades must be numbers of ticks");
      return;
    }

    const result = fadesPatchFor(clip, fadeIn, fadeOut);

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
      data-testid="clip-inspector-audio"
    >
      <label className="clip-field">
        <span className="clip-field__label">Gain (dB)</span>
        <input
          className="clip-field__input"
          data-testid="clip-inspector-gain"
          type="number"
          min={-60}
          max={24}
          step={0.1}
          value={gainDraft}
          disabled={editingLocked}
          onChange={(event) => {
            setGainDraft(event.currentTarget.value);
          }}
          onBlur={commitGain}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
        />
        <span className="clip-field__hint">−60 dB to +24 dB</span>
      </label>

      <div className="clip-field-grid">
        <label className="clip-field">
          <span className="clip-field__label">Fade in (ticks)</span>
          <input
            className="clip-field__input"
            data-testid="clip-inspector-fade-in"
            type="number"
            min={0}
            max={clip.lengthTicks}
            step={1}
            value={fadeInDraft}
            disabled={editingLocked}
            onChange={(event) => {
              setFadeInDraft(event.currentTarget.value);
            }}
            onBlur={commitFades}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
          />
          <span className="clip-field__hint">
            {formatTickLength(clip.fadeInTicks, ppq, timeSignature)}
          </span>
        </label>

        <label className="clip-field">
          <span className="clip-field__label">Fade out (ticks)</span>
          <input
            className="clip-field__input"
            data-testid="clip-inspector-fade-out"
            type="number"
            min={0}
            max={clip.lengthTicks}
            step={1}
            value={fadeOutDraft}
            disabled={editingLocked}
            onChange={(event) => {
              setFadeOutDraft(event.currentTarget.value);
            }}
            onBlur={commitFades}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
          />
          <span className="clip-field__hint">
            {formatTickLength(clip.fadeOutTicks, ppq, timeSignature)}
          </span>
        </label>
      </div>

      <p
        className="clip-inspector__meta"
        data-testid="clip-inspector-audio-meta"
      >
        Source offset {String(clip.sourceOffsetSamples)} ·{" "}
        {String(clip.lengthSamples)} samples @ {String(clip.recordedSampleRate)}{" "}
        Hz
      </p>

      {error.length > 0 ? (
        <p
          className="clip-inspector__error"
          role="alert"
          data-testid="clip-inspector-audio-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
