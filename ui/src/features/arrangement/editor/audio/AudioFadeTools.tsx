import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from "react";

import type { ControlArrangementAudioClip } from "../../../../api/client";
import { secondsForTicks } from "../../model/audioTrimFields";
import { parseNumericField } from "../../model/clipFields";
import { useSyncedDraft } from "../../useSyncedDraft";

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
      className="audio-waveform-editor__tool-group"
      role="group"
      aria-label="Clip fades"
    >
      <span className="audio-waveform-editor__tool-label">Fade</span>
      <label className="audio-waveform-editor__inline-field">
        <span className="audio-waveform-editor__tool-hint">In</span>
        <input
          className="audio-waveform-editor__number"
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
          className="audio-waveform-editor__tool-hint"
          data-testid="audio-editor-fade-in-seconds"
        >
          = {fadeInSeconds.toFixed(3)} s
        </span>
      </label>
      <label className="audio-waveform-editor__inline-field">
        <span className="audio-waveform-editor__tool-hint">Out</span>
        <input
          className="audio-waveform-editor__number"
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
          className="audio-waveform-editor__tool-hint"
          data-testid="audio-editor-fade-out-seconds"
        >
          = {fadeOutSeconds.toFixed(3)} s
        </span>
      </label>
    </div>
  );
}
