import { useRef } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from "react";

import {
  MAX_GAIN_DB,
  MIN_GAIN_DB,
  parseNumericField,
} from "../../../utils/clip-fields";
import { useSyncedDraft } from "../../../hooks/use-synced-draft";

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
      className="inline-flex flex-wrap items-center gap-[4px] min-w-[0] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] audio-waveform-editor__tool-group"
      role="group"
      aria-label="Clip gain and mute"
    >
      <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.06em] uppercase whitespace-nowrap audio-waveform-editor__tool-label">
        Gain
      </span>
      <input
        className="w-[86px] [accent-color:var(--ih-accent)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed max-[900px]:w-[64px] audio-waveform-editor__slider"
        data-testid="audio-editor-gain-slider"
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
        className="min-w-[0] w-[68px] h-[23px] p-[1px_4px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel)] text-[var(--ih-text-bright)] [font:inherit] text-[10px] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed audio-waveform-editor__number"
        data-testid="audio-editor-gain"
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
      <span className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] whitespace-nowrap max-[900px]:text-[8px] audio-waveform-editor__tool-hint">
        dB
      </span>
      <button
        type="button"
        className={`min-h-[23px] p-[1px_7px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed [.audio-waveform-editor\\_\\_placeholder_&]:pointer-events-auto audio-waveform-editor__button${muted ? " [border-color:rgb(224_160_60_/_65%)] [background:rgb(224_160_60_/_14%)] text-[#f0cd8e] audio-waveform-editor__button--on" : ""}`}
        data-testid="audio-editor-mute"
        data-muted={muted ? "true" : "false"}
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
