import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from "react";

import type { ArrangementClipPatch } from "../../../api/arrangement";
import type { ControlArrangementAudioClip } from "../../../api/client";
import { secondsForTicks, ticksForSeconds } from "../utils/audio-trim-fields";
import { fadesPatchFor, parseNumericField } from "../utils/clip-fields";
import { formatTickLength } from "../utils/tick-labels";
import type { TimeSignature } from "../utils/timeline-model";
import { useSyncedDraft } from "../hooks/use-synced-draft";

interface AudioFadeInspectorFieldsProps {
  readonly clip: ControlArrangementAudioClip;
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly editingLocked: boolean;
  readonly onError: (message: string) => void;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
}

function secondsLabel(ticks: number, bpm: number, ppq: number): string {
  return secondsForTicks(ticks, bpm, ppq).toFixed(3);
}

export function AudioFadeInspectorFields({
  clip,
  ppq,
  timeSignature,
  editingLocked,
  onError,
  onUpdateClip,
}: AudioFadeInspectorFieldsProps): ReactElement {
  const [fadeInDraft, setFadeInDraft] = useSyncedDraft(
    String(clip.fadeInTicks),
    `${clip.id}:fade-in`,
  );
  const [fadeOutDraft, setFadeOutDraft] = useSyncedDraft(
    String(clip.fadeOutTicks),
    `${clip.id}:fade-out`,
  );
  const [fadeInSecondsDraft, setFadeInSecondsDraft] = useSyncedDraft(
    secondsLabel(clip.fadeInTicks, clip.recordedBpm, ppq),
    `${clip.id}:fade-in-seconds`,
  );
  const [fadeOutSecondsDraft, setFadeOutSecondsDraft] = useSyncedDraft(
    secondsLabel(clip.fadeOutTicks, clip.recordedBpm, ppq),
    `${clip.id}:fade-out-seconds`,
  );

  const commit = (fadeInTicks: number, fadeOutTicks: number): void => {
    if (editingLocked) return;

    const result = fadesPatchFor(clip, fadeInTicks, fadeOutTicks);

    if (result.error !== null) {
      onError(result.error);
      return;
    }

    onError("");

    if (result.patch !== null) void onUpdateClip(clip.id, result.patch);
  };

  const commitTicks = (): void => {
    const fadeIn = parseNumericField(fadeInDraft);
    const fadeOut = parseNumericField(fadeOutDraft);

    if (fadeIn === null || fadeOut === null) {
      onError("Fades must be numbers of ticks");
      return;
    }

    commit(fadeIn, fadeOut);
  };

  const commitSeconds = (): void => {
    const fadeIn = parseNumericField(fadeInSecondsDraft);
    const fadeOut = parseNumericField(fadeOutSecondsDraft);

    if (fadeIn === null || fadeOut === null) {
      onError("Fades must be numbers of seconds");
      return;
    }

    if (fadeIn < 0 || fadeOut < 0) {
      onError("Fades must be non-negative");
      return;
    }

    commit(
      ticksForSeconds(fadeIn, clip.recordedBpm, ppq),
      ticksForSeconds(fadeOut, clip.recordedBpm, ppq),
    );
  };

  const onEnterBlur = (
    event: ReactKeyboardEvent<HTMLInputElement>,
    reset: () => void,
  ): void => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (event.key === "Escape") {
      reset();
      event.currentTarget.blur();
    }
  };

  return (
    <>
      <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[6px] clip-field-grid">
        <label className="flex flex-col gap-[2px] min-w-[0] clip-field">
          <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
            Fade in (ticks)
          </span>
          <input
            className="min-w-[0] h-[25px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[11px] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed clip-field__input"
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
            onBlur={commitTicks}
            onKeyDown={(event) => {
              onEnterBlur(event, () => {
                setFadeInDraft(String(clip.fadeInTicks));
              });
            }}
          />
          <span className="overflow-hidden text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-ellipsis whitespace-nowrap clip-field__hint">
            {formatTickLength(clip.fadeInTicks, ppq, timeSignature)}
          </span>
        </label>

        <label className="flex flex-col gap-[2px] min-w-[0] clip-field">
          <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
            Fade out (ticks)
          </span>
          <input
            className="min-w-[0] h-[25px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[11px] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed clip-field__input"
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
            onBlur={commitTicks}
            onKeyDown={(event) => {
              onEnterBlur(event, () => {
                setFadeOutDraft(String(clip.fadeOutTicks));
              });
            }}
          />
          <span className="overflow-hidden text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-ellipsis whitespace-nowrap clip-field__hint">
            {formatTickLength(clip.fadeOutTicks, ppq, timeSignature)}
          </span>
        </label>

        <label className="flex flex-col gap-[2px] min-w-[0] clip-field">
          <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
            Fade in (s)
          </span>
          <input
            className="min-w-[0] h-[25px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[11px] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed clip-field__input"
            data-testid="clip-inspector-fade-in-seconds"
            type="number"
            min={0}
            step={0.001}
            value={fadeInSecondsDraft}
            disabled={editingLocked}
            onChange={(event) => {
              setFadeInSecondsDraft(event.currentTarget.value);
            }}
            onBlur={commitSeconds}
            onKeyDown={(event) => {
              onEnterBlur(event, () => {
                setFadeInSecondsDraft(
                  secondsLabel(clip.fadeInTicks, clip.recordedBpm, ppq),
                );
              });
            }}
          />
          <span className="overflow-hidden text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-ellipsis whitespace-nowrap clip-field__hint">
            {String(clip.fadeInTicks)} ticks
          </span>
        </label>

        <label className="flex flex-col gap-[2px] min-w-[0] clip-field">
          <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
            Fade out (s)
          </span>
          <input
            className="min-w-[0] h-[25px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[11px] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed clip-field__input"
            data-testid="clip-inspector-fade-out-seconds"
            type="number"
            min={0}
            step={0.001}
            value={fadeOutSecondsDraft}
            disabled={editingLocked}
            onChange={(event) => {
              setFadeOutSecondsDraft(event.currentTarget.value);
            }}
            onBlur={commitSeconds}
            onKeyDown={(event) => {
              onEnterBlur(event, () => {
                setFadeOutSecondsDraft(
                  secondsLabel(clip.fadeOutTicks, clip.recordedBpm, ppq),
                );
              });
            }}
          />
          <span className="overflow-hidden text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-ellipsis whitespace-nowrap clip-field__hint">
            {String(clip.fadeOutTicks)} ticks
          </span>
        </label>
      </div>
    </>
  );
}
