import type { PointerEvent as ReactPointerEvent, ReactElement } from "react";

import type { ControlArrangementAudioClip } from "../../../../../api/client";
import { tickToPx } from "../../../utils/timeline-model";
import type { AudioDragMode } from "../hooks/use-audio-editor-drag";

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
        className={`absolute top-[0] bottom-[0] z-[6] w-[10px] p-[0] [border:0] [background:transparent] cursor-ew-resize [touch-action:none] [&::after]:absolute [&::after]:top-[0] [&::after]:bottom-[0] [&::after]:left-[3px] [&::after]:w-[4px] [&::after]:rounded-[2px] [&::after]:[background:var(--ih-accent-bright)] [&::after]:shadow-[0_0_5px_rgb(255_194_102_/_55%)] [&::after]:content-[''] [&::after]:opacity-[0.78] [&:hover::after]:opacity-[1] [&:hover::after]:shadow-[0_0_8px_rgb(255_194_102_/_85%)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent-bright)] [&:focus-visible]:outline-offset-[1px] audio-waveform-editor__trim left-[0] audio-waveform-editor__trim--start${dragMode === "trim-start" ? " [&::after]:opacity-[1] [&::after]:shadow-[0_0_8px_rgb(255_194_102_/_85%)] [border-color:#ffd899] shadow-[0_0_7px_rgb(255_194_102_/_70%)] audio-waveform-editor__handle--dragging" : ""}`}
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
        className={`absolute top-[0] bottom-[0] z-[6] w-[10px] p-[0] [border:0] [background:transparent] cursor-ew-resize [touch-action:none] [&::after]:absolute [&::after]:top-[0] [&::after]:bottom-[0] [&::after]:left-[3px] [&::after]:w-[4px] [&::after]:rounded-[2px] [&::after]:[background:var(--ih-accent-bright)] [&::after]:shadow-[0_0_5px_rgb(255_194_102_/_55%)] [&::after]:content-[''] [&::after]:opacity-[0.78] [&:hover::after]:opacity-[1] [&:hover::after]:shadow-[0_0_8px_rgb(255_194_102_/_85%)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent-bright)] [&:focus-visible]:outline-offset-[1px] audio-waveform-editor__trim right-[0] audio-waveform-editor__trim--end${dragMode === "trim-end" ? " [&::after]:opacity-[1] [&::after]:shadow-[0_0_8px_rgb(255_194_102_/_85%)] [border-color:#ffd899] shadow-[0_0_7px_rgb(255_194_102_/_70%)] audio-waveform-editor__handle--dragging" : ""}`}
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
        className={`absolute top-[3px] z-[7] w-[14px] h-[18px] p-[0] [border:1px_solid_rgb(255_194_102_/_75%)] rounded-[3px] [background:rgb(34_28_18_/_90%)] cursor-ew-resize [touch-action:none] [&::before]:absolute [&::before]:top-[3px] [&::before]:left-[3px] [&::before]:w-[6px] [&::before]:h-[10px] [&::before]:[background:var(--ih-accent-bright)] [&::before]:[clip-path:polygon(0_100%,_100%_100%,_100%_0)] [&::before]:content-[''] [&:hover]:[border-color:#ffd899] [&:hover]:shadow-[0_0_7px_rgb(255_194_102_/_70%)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent-bright)] [&:focus-visible]:outline-offset-[1px] audio-waveform-editor__fade-handle audio-waveform-editor__fade-handle--in${dragMode === "fade-in" ? " [&::after]:opacity-[1] [&::after]:shadow-[0_0_8px_rgb(255_194_102_/_85%)] [border-color:#ffd899] shadow-[0_0_7px_rgb(255_194_102_/_70%)] audio-waveform-editor__handle--dragging" : ""}`}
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
        className={`absolute top-[3px] z-[7] w-[14px] h-[18px] p-[0] [border:1px_solid_rgb(255_194_102_/_75%)] rounded-[3px] [background:rgb(34_28_18_/_90%)] cursor-ew-resize [touch-action:none] [&::before]:absolute [&::before]:top-[3px] [&::before]:left-[3px] [&::before]:w-[6px] [&::before]:h-[10px] [&::before]:[background:var(--ih-accent-bright)] [&::before]:[clip-path:polygon(0_100%,_100%_100%,_100%_0)] [&::before]:content-[''] [&:hover]:[border-color:#ffd899] [&:hover]:shadow-[0_0_7px_rgb(255_194_102_/_70%)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent-bright)] [&:focus-visible]:outline-offset-[1px] audio-waveform-editor__fade-handle [&::before]:[clip-path:polygon(0_100%,_100%_100%,_0_0)] audio-waveform-editor__fade-handle--out${dragMode === "fade-out" ? " [&::after]:opacity-[1] [&::after]:shadow-[0_0_8px_rgb(255_194_102_/_85%)] [border-color:#ffd899] shadow-[0_0_7px_rgb(255_194_102_/_70%)] audio-waveform-editor__handle--dragging" : ""}`}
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
