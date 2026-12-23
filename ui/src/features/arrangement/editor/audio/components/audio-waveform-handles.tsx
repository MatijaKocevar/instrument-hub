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

  const trimClass = (active: boolean): string =>
    `absolute top-[0] bottom-[0] z-[6] w-[10px] p-[0] [border:0] [background:transparent] cursor-ew-resize [touch-action:none] [&::after]:absolute [&::after]:top-[0] [&::after]:bottom-[0] [&::after]:left-[3px] [&::after]:w-[3px] [&::after]:content-[''] [&:hover::after]:opacity-[1] [&:hover::after]:[background:var(--ab-orange-bright)] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:outline-offset-0 audio-waveform-editor__trim ${
      active
        ? "[&::after]:opacity-[1] [&::after]:[background:var(--ab-orange-bright)] audio-waveform-editor__handle--dragging"
        : "[&::after]:opacity-[0.85] [&::after]:[background:var(--ab-orange)]"
    }`;
  const fadeHandleClass = (active: boolean): string =>
    `absolute top-[3px] z-[7] w-[14px] h-[18px] border p-[0] [background:var(--ab-row)] cursor-ew-resize [touch-action:none] [&::before]:absolute [&::before]:top-[3px] [&::before]:left-[3px] [&::before]:w-[6px] [&::before]:h-[10px] [&::before]:content-[''] [&:hover]:[border-color:var(--ab-orange-bright)] [&:hover::before]:[background:var(--ab-orange-bright)] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:outline-offset-0 audio-waveform-editor__fade-handle ${
      active
        ? "[border-color:var(--ab-orange-bright)] [&::before]:[background:var(--ab-orange-bright)] audio-waveform-editor__handle--dragging"
        : "[border-color:var(--ab-orange)] [&::before]:[background:var(--ab-orange)]"
    }`;

  return (
    <>
      <button
        type="button"
        className={`${trimClass(dragMode === "trim-start")} left-[0] audio-waveform-editor__trim--start`}
        data-testid="audio-editor-trim-start"
        data-tick={clip.startTick}
        data-source-offset={clip.sourceOffsetSamples}
        data-dragging={dragMode === "trim-start" ? "true" : "false"}
        data-help="Drag to trim the start of the clip; this changes the source offset."
        aria-label="Trim clip start"
        title="Drag to trim clip start (left edge); numeric fields in the inspector"
        onPointerDown={onTrimStart}
      />
      <button
        type="button"
        className={`${trimClass(dragMode === "trim-end")} right-[0] audio-waveform-editor__trim--end`}
        data-testid="audio-editor-trim-end"
        data-tick={clip.startTick + clip.lengthTicks}
        data-length-samples={clip.lengthSamples}
        data-dragging={dragMode === "trim-end" ? "true" : "false"}
        data-help="Drag to trim the end of the clip; this changes the clip length."
        aria-label="Trim clip end"
        title="Drag to trim clip end (right edge); numeric fields in the inspector"
        onPointerDown={onTrimEnd}
      />
      <button
        type="button"
        className={`${fadeHandleClass(dragMode === "fade-in")} [&::before]:[clip-path:polygon(0_100%,_100%_100%,_100%_0)] audio-waveform-editor__fade-handle--in`}
        data-testid="audio-editor-fade-in-handle"
        data-tick={clip.fadeInTicks}
        data-dragging={dragMode === "fade-in" ? "true" : "false"}
        data-help="Drag to set the fade-in length."
        style={{ left: fadeInLeft }}
        aria-label="Fade in handle"
        title="Drag to set fade in length"
        onPointerDown={onFadeIn}
      />
      <button
        type="button"
        className={`${fadeHandleClass(dragMode === "fade-out")} [&::before]:[clip-path:polygon(0_100%,_100%_100%,_0_0)] audio-waveform-editor__fade-handle--out`}
        data-testid="audio-editor-fade-out-handle"
        data-tick={clip.fadeOutTicks}
        data-dragging={dragMode === "fade-out" ? "true" : "false"}
        data-help="Drag to set the fade-out length."
        style={{ left: fadeOutLeft }}
        aria-label="Fade out handle"
        title="Drag to set fade out length"
        onPointerDown={onFadeOut}
      />
    </>
  );
}
