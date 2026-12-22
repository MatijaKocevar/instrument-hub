import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from "react";

import type { ControlArrangementAudioClip } from "../../../../../api/client";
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
      className="inline-flex flex-wrap items-center gap-[4px] min-w-[0] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] audio-waveform-editor__tool-group"
      role="group"
      aria-label="Clip fades"
    >
      <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.06em] uppercase whitespace-nowrap audio-waveform-editor__tool-label">
        Fade
      </span>
      <label className="inline-flex items-center gap-[3px] min-w-[0] audio-waveform-editor__inline-field">
        <span className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] whitespace-nowrap max-[900px]:text-[8px] audio-waveform-editor__tool-hint">
          In
        </span>
        <input
          className="min-w-[0] w-[68px] h-[23px] p-[1px_4px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel)] text-[var(--ih-text-bright)] [font:inherit] text-[10px] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed audio-waveform-editor__number"
          data-testid="audio-editor-fade-in"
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
          className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] whitespace-nowrap max-[900px]:text-[8px] audio-waveform-editor__tool-hint"
          data-testid="audio-editor-fade-in-seconds"
        >
          = {fadeInSeconds.toFixed(3)} s
        </span>
      </label>
      <label className="inline-flex items-center gap-[3px] min-w-[0] audio-waveform-editor__inline-field">
        <span className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] whitespace-nowrap max-[900px]:text-[8px] audio-waveform-editor__tool-hint">
          Out
        </span>
        <input
          className="min-w-[0] w-[68px] h-[23px] p-[1px_4px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel)] text-[var(--ih-text-bright)] [font:inherit] text-[10px] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed audio-waveform-editor__number"
          data-testid="audio-editor-fade-out"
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
          className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] whitespace-nowrap max-[900px]:text-[8px] audio-waveform-editor__tool-hint"
          data-testid="audio-editor-fade-out-seconds"
        >
          = {fadeOutSeconds.toFixed(3)} s
        </span>
      </label>
    </div>
  );
}
