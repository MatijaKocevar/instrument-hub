import { useRef } from "react";
import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../../api/arrangement";
import type { ControlArrangementClip } from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import type { TimeSignature } from "../utils/timeline-model";
import { ClipStyleFields } from "./clip-style-fields";
import {
  lengthPatchFor,
  namePatchFor,
  parseNumericField,
  startPatchFor,
} from "../utils/clip-fields";
import { isClipCompatibleWithTrack } from "../utils/clip-drag";
import { formatBarBeat, formatTickLength } from "../utils/tick-labels";
import { useSyncedDraft } from "../hooks/use-synced-draft";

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
    <div
      className="flex flex-col gap-[6px] min-w-[0] clip-inspector__fields"
      data-testid="clip-inspector-fields"
    >
      <label className="flex flex-col gap-[2px] min-w-[0] clip-field">
        <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
          Name
        </span>
        <input
          className="min-w-[0] h-[25px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[11px] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed clip-field__input"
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

      <label className="flex flex-col gap-[2px] min-w-[0] clip-field">
        <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
          Track
        </span>
        <select
          className="min-w-[0] h-[25px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[11px] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed clip-field__input"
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

      <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[6px] clip-field-grid">
        <label className="flex flex-col gap-[2px] min-w-[0] clip-field">
          <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
            Start (ticks)
          </span>
          <input
            className="min-w-[0] h-[25px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[11px] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed clip-field__input"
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
            className="overflow-hidden text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-ellipsis whitespace-nowrap clip-field__hint"
            data-testid="clip-inspector-start-label"
          >
            Bar {formatBarBeat(clip.startTick, ppq, timeSignature)}
          </span>
        </label>

        <label className="flex flex-col gap-[2px] min-w-[0] clip-field">
          <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
            Length (ticks)
          </span>
          <input
            className="min-w-[0] h-[25px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[11px] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed clip-field__input"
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
            className="overflow-hidden text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-ellipsis whitespace-nowrap clip-field__hint"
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
          className="m-[0] p-[4px_6px] [border:1px_solid_rgb(217_97_97_/_55%)] rounded-[4px] [background:var(--ih-danger-soft)] text-[var(--ih-danger-text)] text-[10px] leading-[1.35] clip-inspector__error"
          role="alert"
          data-testid="clip-inspector-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
