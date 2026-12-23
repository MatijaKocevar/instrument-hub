import { useRef } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from "react";

import {
  MAX_GAIN_DB,
  MIN_GAIN_DB,
  parseNumericField,
} from "../../../utils/clip-fields";
import { useSyncedDraft } from "../../../hooks/use-synced-draft";
import { AB_BUTTON, AB_BUTTON_ACTIVE, AB_INPUT, cx } from "../../../../../ui";

interface AudioGainToolsProps {
  readonly clipId: string;
  readonly gainDb: number;
  readonly savedGainDb: number;
  readonly muted: boolean;
  readonly editingLocked: boolean;
  readonly onPreviewGain: (value: number | null) => void;
  readonly onCommitGain: (value: number) => Promise<boolean>;
  readonly onToggleMute: () => void;
  readonly onError: (message: string) => void;
}

export function AudioGainTools({
  clipId,
  gainDb,
  savedGainDb,
  muted,
  editingLocked,
  onPreviewGain,
  onCommitGain,
  onToggleMute,
  onError,
}: AudioGainToolsProps): ReactElement {
  const [draft, setDraft] = useSyncedDraft(
    String(savedGainDb),
    `${clipId}:editor-gain`,
  );
  const sliderDirtyRef = useRef(false);
  const latestGainRef = useRef(gainDb);

  latestGainRef.current = gainDb;

  const commitSlider = (): void => {
    if (!sliderDirtyRef.current) return;

    sliderDirtyRef.current = false;
    const value = latestGainRef.current;

    onPreviewGain(null);
    void onCommitGain(value);
  };

  const commitNumeric = (): void => {
    if (editingLocked) return;

    const value = parseNumericField(draft);

    if (value === null || value < MIN_GAIN_DB || value > MAX_GAIN_DB) {
      onPreviewGain(null);
      onError(
        `Gain must be between ${String(MIN_GAIN_DB)} and ${String(MAX_GAIN_DB)} dB`,
      );
      setDraft(String(savedGainDb));
      return;
    }

    onPreviewGain(null);
    void onCommitGain(value);
  };

  const onNumericKeyDown = (
    event: ReactKeyboardEvent<HTMLInputElement>,
  ): void => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onPreviewGain(null);
      setDraft(String(savedGainDb));
      event.currentTarget.blur();
    }
  };

  return (
    <div
      className="inline-flex min-w-[0] flex-wrap items-center gap-[4px] border-r border-[var(--ab-line)] pr-[6px] last:border-r-0 last:pr-0 audio-waveform-editor__tool-group"
      role="group"
      aria-label="Clip gain and mute"
    >
      <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-muted)] whitespace-nowrap audio-waveform-editor__tool-label">
        Gain
      </span>
      <input
        className="w-[86px] max-[900px]:w-[64px] [accent-color:var(--ab-orange)] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.45] audio-waveform-editor__slider"
        data-testid="audio-editor-gain-slider"
        data-help="Drag to adjust the clip gain; the change is committed when released."
        type="range"
        aria-label="Clip gain in dB"
        min={MIN_GAIN_DB}
        max={MAX_GAIN_DB}
        step={0.1}
        value={gainDb}
        disabled={editingLocked}
        onChange={(event) => {
          const value = Number(event.currentTarget.value);

          if (!Number.isFinite(value)) return;

          sliderDirtyRef.current = true;
          setDraft(String(value));
          onPreviewGain(value);
        }}
        onPointerUp={commitSlider}
        onTouchEnd={commitSlider}
        onKeyUp={commitSlider}
        onBlur={commitSlider}
      />
      <input
        className={cx(
          AB_INPUT,
          "w-[64px] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] audio-waveform-editor__number",
        )}
        data-testid="audio-editor-gain"
        data-help="Type an exact clip gain in decibels; press Enter or leave the field to apply."
        type="number"
        aria-label="Clip gain in dB"
        min={MIN_GAIN_DB}
        max={MAX_GAIN_DB}
        step={0.1}
        value={draft}
        disabled={editingLocked}
        onChange={(event) => {
          const text = event.currentTarget.value;

          setDraft(text);
          const value = parseNumericField(text);

          if (value !== null && value >= MIN_GAIN_DB && value <= MAX_GAIN_DB)
            onPreviewGain(value);
          else onPreviewGain(null);
        }}
        onBlur={commitNumeric}
        onKeyDown={onNumericKeyDown}
      />
      <span className="text-[9px] text-[var(--ab-dim)] [font-family:var(--ih-mono)] whitespace-nowrap audio-waveform-editor__tool-hint">
        dB
      </span>
      <button
        type="button"
        className={cx(
          AB_BUTTON,
          muted && AB_BUTTON_ACTIVE,
          "audio-waveform-editor__button",
          muted && "audio-waveform-editor__button--on",
        )}
        data-testid="audio-editor-mute"
        data-muted={muted ? "true" : "false"}
        data-help={
          muted ? "Unmute the selected clip." : "Mute the selected audio clip."
        }
        aria-pressed={muted}
        title={muted ? "Unmute clip" : "Mute clip"}
        disabled={editingLocked}
        onClick={onToggleMute}
      >
        {muted ? "Muted" : "Mute"}
      </button>
    </div>
  );
}
