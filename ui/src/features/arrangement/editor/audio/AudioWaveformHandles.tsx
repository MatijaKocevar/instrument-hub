import type { PointerEvent as ReactPointerEvent, ReactElement } from "react";

import type { ControlArrangementAudioClip } from "../../../../api/client";
import { tickToPx } from "../../timelineModel";
import type { AudioDragMode } from "./useAudioEditorDrag";

interface AudioWaveformHandlesProps {
  readonly clip: ControlArrangementAudioClip;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly contentWidth: number;
  readonly dragMode: AudioDragMode | null;
  readonly onTrimStart: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly onTrimEnd: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly onFadeIn: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly onFadeOut: (event: ReactPointerEvent<HTMLElement>) => void;
}

export function AudioWaveformHandles({
  clip,
  ppq,
  pixelsPerQuarter,
  contentWidth,
  dragMode,
  onTrimStart,
  onTrimEnd,
  onFadeIn,
  onFadeOut,
}: AudioWaveformHandlesProps): ReactElement {
  const fadeInPx = tickToPx(clip.fadeInTicks, ppq, pixelsPerQuarter);
  const fadeOutPx = tickToPx(clip.fadeOutTicks, ppq, pixelsPerQuarter);
  const fadeInLeft = Math.max(0, fadeInPx - 7);
  const fadeOutLeft = Math.max(0, contentWidth - fadeOutPx - 7);

  return (
    <>
      <button
        type="button"
        className={`audio-waveform-editor__trim audio-waveform-editor__trim--start${dragMode === "trim-start" ? " audio-waveform-editor__handle--dragging" : ""}`}
        data-testid="audio-editor-trim-start"
        data-tick={clip.startTick}
        data-source-offset={clip.sourceOffsetSamples}
        data-dragging={dragMode === "trim-start" ? "true" : "false"}
        aria-label="Trim clip start"
        title="Drag to trim clip start (left edge); numeric fields in the inspector"
        onPointerDown={onTrimStart}
      />
      <button
        type="button"
        className={`audio-waveform-editor__trim audio-waveform-editor__trim--end${dragMode === "trim-end" ? " audio-waveform-editor__handle--dragging" : ""}`}
        data-testid="audio-editor-trim-end"
        data-tick={clip.startTick + clip.lengthTicks}
        data-length-samples={clip.lengthSamples}
        data-dragging={dragMode === "trim-end" ? "true" : "false"}
        aria-label="Trim clip end"
        title="Drag to trim clip end (right edge); numeric fields in the inspector"
        onPointerDown={onTrimEnd}
      />
      <button
        type="button"
        className={`audio-waveform-editor__fade-handle audio-waveform-editor__fade-handle--in${dragMode === "fade-in" ? " audio-waveform-editor__handle--dragging" : ""}`}
        data-testid="audio-editor-fade-in-handle"
        data-tick={clip.fadeInTicks}
        data-dragging={dragMode === "fade-in" ? "true" : "false"}
        style={{ left: fadeInLeft }}
        aria-label="Fade in handle"
        title="Drag to set fade in length"
        onPointerDown={onFadeIn}
      />
      <button
        type="button"
        className={`audio-waveform-editor__fade-handle audio-waveform-editor__fade-handle--out${dragMode === "fade-out" ? " audio-waveform-editor__handle--dragging" : ""}`}
        data-testid="audio-editor-fade-out-handle"
        data-tick={clip.fadeOutTicks}
        data-dragging={dragMode === "fade-out" ? "true" : "false"}
        style={{ left: fadeOutLeft }}
        aria-label="Fade out handle"
        title="Drag to set fade out length"
        onPointerDown={onFadeOut}
      />
    </>
  );
}
