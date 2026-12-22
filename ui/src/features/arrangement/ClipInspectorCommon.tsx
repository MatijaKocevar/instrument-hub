import { useRef } from "react";
import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../api/arrangement";
import type { ControlArrangementClip } from "../../api/client";
import type { ArrangementLaneTrack } from "./arrangementTypes";
import type { TimeSignature } from "./timelineModel";
import { ClipStyleFields } from "./ClipStyleFields";
import {
  lengthPatchFor,
  namePatchFor,
  parseNumericField,
  startPatchFor,
} from "./model/clipFields";
import { isClipCompatibleWithTrack } from "./model/clipDrag";
import { formatBarBeat, formatTickLength } from "./model/tickLabels";
import { useSyncedDraft } from "./useSyncedDraft";

interface ClipInspectorCommonProps {
  readonly clip: ControlArrangementClip;
  readonly tracks: readonly ArrangementLaneTrack[];
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly audioAssetLength: number | null;
  readonly editingLocked: boolean;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
  readonly onMoveClip: (
    clipId: string,
    move: { startTick?: number; trackId?: string },
  ) => Promise<boolean>;
}

export function ClipInspectorCommon({
  clip,
  tracks,
  ppq,
  timeSignature,
  audioAssetLength,
  editingLocked,
  onUpdateClip,
  onMoveClip,
}: ClipInspectorCommonProps): ReactElement {
  const [nameDraft, setNameDraft] = useSyncedDraft(
    clip.name,
    `${clip.id}:name`,
  );
  const [startDraft, setStartDraft] = useSyncedDraft(
    String(clip.startTick),
    `${clip.id}:start`,
  );
  const [lengthDraft, setLengthDraft] = useSyncedDraft(
    String(clip.lengthTicks),
    `${clip.id}:length`,
  );
  const [error, setError] = useSyncedDraft("", `${clip.id}:error`);
  const skipBlurRef = useRef(false);

  const commitName = (): void => {
    if (skipBlurRef.current) {
      skipBlurRef.current = false;
      return;
    }

    if (editingLocked) return;

    const result = namePatchFor(clip, nameDraft);

    if (result.error !== null) {
      setError(result.error);
      return;
    }

    setError("");

    if (result.patch !== null) void onUpdateClip(clip.id, result.patch);
  };

  const commitStart = (): void => {
    if (skipBlurRef.current) {
      skipBlurRef.current = false;
      return;
    }

    if (editingLocked) return;

    const value = parseNumericField(startDraft);

    if (value === null) {
      setError("Start must be a number of ticks");
      return;
    }

    const result = startPatchFor(value);

    if (result.error !== null) {
      setError(result.error);
      return;
    }

    setError("");

    if (value !== clip.startTick)
      void onMoveClip(clip.id, { startTick: value });
  };

  const commitLength = (): void => {
    if (skipBlurRef.current) {
      skipBlurRef.current = false;
      return;
    }

    if (editingLocked) return;

    const value = parseNumericField(lengthDraft);

    if (value === null) {
      setError("Length must be a number of ticks");
      return;
    }

    const result = lengthPatchFor(clip, value, audioAssetLength);

    if (result.error !== null) {
      setError(result.error);
      return;
    }

    setError("");

    if (result.patch !== null) void onUpdateClip(clip.id, result.patch);
  };

  return (
    <div className="clip-inspector__fields" data-testid="clip-inspector-fields">
      <label className="clip-field">
        <span className="clip-field__label">Name</span>
        <input
          className="clip-field__input"
          data-testid="clip-inspector-name"
          value={nameDraft}
          maxLength={120}
          disabled={editingLocked}
          onChange={(event) => {
            setNameDraft(event.currentTarget.value);
          }}
          onBlur={commitName}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            } else if (event.key === "Escape") {
              event.preventDefault();
              skipBlurRef.current = true;
              setNameDraft(clip.name);
              event.currentTarget.blur();
            }
          }}
        />
      </label>

      <label className="clip-field">
        <span className="clip-field__label">Track</span>
        <select
          className="clip-field__input"
          data-testid="clip-inspector-track"
          value={clip.trackId}
          disabled={editingLocked}
          onChange={(event) => {
            const trackId = event.currentTarget.value;

            if (trackId !== clip.trackId) void onMoveClip(clip.id, { trackId });
          }}
        >
          {tracks.map((track) => {
            const compatible = isClipCompatibleWithTrack(clip, track);

            return (
              <option key={track.id} value={track.id} disabled={!compatible}>
                {track.name} · {track.recordMode.toUpperCase()}
                {compatible ? "" : " (incompatible)"}
              </option>
            );
          })}
        </select>
      </label>

      <div className="clip-field-grid">
        <label className="clip-field">
          <span className="clip-field__label">Start (ticks)</span>
          <input
            className="clip-field__input"
            data-testid="clip-inspector-start"
            type="number"
            min={0}
            step={1}
            value={startDraft}
            disabled={editingLocked}
            onChange={(event) => {
              setStartDraft(event.currentTarget.value);
            }}
            onBlur={commitStart}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              } else if (event.key === "Escape") {
                event.preventDefault();
                skipBlurRef.current = true;
                setStartDraft(String(clip.startTick));
                event.currentTarget.blur();
              }
            }}
          />
          <span
            className="clip-field__hint"
            data-testid="clip-inspector-start-label"
          >
            Bar {formatBarBeat(clip.startTick, ppq, timeSignature)}
          </span>
        </label>

        <label className="clip-field">
          <span className="clip-field__label">Length (ticks)</span>
          <input
            className="clip-field__input"
            data-testid="clip-inspector-length"
            type="number"
            min={1}
            step={1}
            value={lengthDraft}
            disabled={editingLocked}
            onChange={(event) => {
              setLengthDraft(event.currentTarget.value);
            }}
            onBlur={commitLength}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              } else if (event.key === "Escape") {
                event.preventDefault();
                skipBlurRef.current = true;
                setLengthDraft(String(clip.lengthTicks));
                event.currentTarget.blur();
              }
            }}
          />
          <span
            className="clip-field__hint"
            data-testid="clip-inspector-length-label"
          >
            {formatTickLength(clip.lengthTicks, ppq, timeSignature)} ·{" "}
            {String(clip.lengthTicks)}
          </span>
        </label>
      </div>

      <ClipStyleFields
        clip={clip}
        editingLocked={editingLocked}
        onUpdateClip={onUpdateClip}
      />

      {error.length > 0 ? (
        <p
          className="clip-inspector__error"
          role="alert"
          data-testid="clip-inspector-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
