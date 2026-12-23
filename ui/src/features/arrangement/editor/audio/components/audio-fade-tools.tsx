import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from "react";

import type { ControlArrangementAudioClip } from "../../../../../api/client";
import { AB_INPUT, cx } from "../../../../../ui";
import { secondsForTicks } from "../../../utils/audio-trim-fields";
import { parseNumericField } from "../../../utils/clip-fields";
import { useSyncedDraft } from "../../../hooks/use-synced-draft";

interface AudioFadeToolsProps {
  readonly clip: ControlArrangementAudioClip;
  readonly ppq: number;
  readonly editingLocked: boolean;
  readonly onError: (message: string) => void;
  readonly onCommitFades: (
    fadeInTicks: number,
    fadeOutTicks: number,
  ) => Promise<boolean>;
}

export function AudioFadeTools({
  clip,
  ppq,
  editingLocked,
  onError,
  onCommitFades,
}: AudioFadeToolsProps): ReactElement {
  const [fadeInDraft, setFadeInDraft] = useSyncedDraft(
    String(clip.fadeInTicks),
    `${clip.id}:editor-fade-in`,
  );
  const [fadeOutDraft, setFadeOutDraft] = useSyncedDraft(
    String(clip.fadeOutTicks),
    `${clip.id}:editor-fade-out`,
  );

  const commit = (): void => {
    if (editingLocked) return;

    const fadeIn = parseNumericField(fadeInDraft);
    const fadeOut = parseNumericField(fadeOutDraft);

    if (
      fadeIn === null ||
      fadeOut === null ||
      !Number.isInteger(fadeIn) ||
      !Number.isInteger(fadeOut)
    ) {
      onError("Fades must be whole numbers of ticks");
      return;
    }

    void onCommitFades(fadeIn, fadeOut);
  };

  const onKeyDown = (
    event: ReactKeyboardEvent<HTMLInputElement>,
    reset: () => void,
  ): void => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      reset();
      event.currentTarget.blur();
    }
  };

  const fadeInSeconds = secondsForTicks(
    clip.fadeInTicks,
    clip.recordedBpm,
    ppq,
  );
  const fadeOutSeconds = secondsForTicks(
    clip.fadeOutTicks,
    clip.recordedBpm,
    ppq,
  );

  return (
    <div
      className="inline-flex min-w-[0] flex-wrap items-center gap-[4px] border-r border-[var(--ab-line)] pr-[6px] last:border-r-0 last:pr-0 audio-waveform-editor__tool-group"
      role="group"
      aria-label="Clip fades"
    >
      <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] whitespace-nowrap audio-waveform-editor__tool-label">
        Fade
      </span>
      <label className="inline-flex min-w-[0] items-center gap-[3px] audio-waveform-editor__inline-field">
        <span className="text-[9px] text-[var(--ab-dim)] [font-family:var(--ih-mono)] whitespace-nowrap audio-waveform-editor__tool-hint">
          In
        </span>
        <input
          className={cx(
            AB_INPUT,
            "w-[62px] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] audio-waveform-editor__number",
          )}
          data-testid="audio-editor-fade-in"
          data-help="Length of the clip fade-in in ticks; press Enter or leave the field to apply."
          type="number"
          aria-label="Fade in ticks"
          min={0}
          max={clip.lengthTicks}
          step={1}
          value={fadeInDraft}
          disabled={editingLocked}
          onChange={(event) => {
            setFadeInDraft(event.currentTarget.value);
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            onKeyDown(event, () => {
              setFadeInDraft(String(clip.fadeInTicks));
            });
          }}
        />
        <span
          className="text-[9px] text-[var(--ab-dim)] [font-family:var(--ih-mono)] whitespace-nowrap audio-waveform-editor__tool-hint"
          data-testid="audio-editor-fade-in-seconds"
        >
          = {fadeInSeconds.toFixed(3)} s
        </span>
      </label>
      <label className="inline-flex min-w-[0] items-center gap-[3px] audio-waveform-editor__inline-field">
        <span className="text-[9px] text-[var(--ab-dim)] [font-family:var(--ih-mono)] whitespace-nowrap audio-waveform-editor__tool-hint">
          Out
        </span>
        <input
          className={cx(
            AB_INPUT,
            "w-[62px] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] audio-waveform-editor__number",
          )}
          data-testid="audio-editor-fade-out"
          data-help="Length of the clip fade-out in ticks; press Enter or leave the field to apply."
          type="number"
          aria-label="Fade out ticks"
          min={0}
          max={clip.lengthTicks}
          step={1}
          value={fadeOutDraft}
          disabled={editingLocked}
          onChange={(event) => {
            setFadeOutDraft(event.currentTarget.value);
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            onKeyDown(event, () => {
              setFadeOutDraft(String(clip.fadeOutTicks));
            });
          }}
        />
        <span
          className="text-[9px] text-[var(--ab-dim)] [font-family:var(--ih-mono)] whitespace-nowrap audio-waveform-editor__tool-hint"
          data-testid="audio-editor-fade-out-seconds"
        >
          = {fadeOutSeconds.toFixed(3)} s
        </span>
      </label>
    </div>
  );
}
