import { variantClass } from "../../../class-variants";
import type { CSSProperties, ReactElement } from "react";

import type { ControlArrangementClip } from "../../../api/client";
import { safeClipColour, withAlpha } from "../utils/arrangement-model";
import { MidiClipPreview } from "./midi-clip-preview";
import { tickToPx } from "../utils/timeline-model";

interface ClipDragGhostProps {
  readonly clip: ControlArrangementClip;
  readonly trackColour: string;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly startTick: number;
  readonly incompatible: boolean;
}

export function ClipDragGhost({
  clip,
  trackColour,
  ppq,
  pixelsPerQuarter,
  startTick,
  incompatible,
}: ClipDragGhostProps): ReactElement {
  const colour = safeClipColour(clip.colour, trackColour);
  const left = tickToPx(startTick, ppq, pixelsPerQuarter);
  const width = Math.max(6, tickToPx(clip.lengthTicks, ppq, pixelsPerQuarter));
  const style = {
    left,
    width,
    "--clip-colour": colour,
    "--clip-bg": withAlpha(colour, 0.88),
    "--clip-bg-strong": colour,
    "--clip-border": withAlpha(colour, 1),
    "--clip-text": "#191919",
  } as CSSProperties;

  return (
    <div
      className={`pointer-events-none absolute top-[5px] bottom-[5px] z-[8] flex min-w-[4px] flex-col overflow-hidden rounded-[2px] border border-solid [border-color:var(--clip-border)] [background:var(--clip-bg)] text-[#191919] opacity-[0.85] [outline:2px_solid_var(--ab-orange)] outline-offset-[0px] max-[900px]:top-[4px] max-[900px]:bottom-[4px] arrangement-clip arrangement-clip--ghost ${variantClass("arrangement-clip--", clip.type)} arrangement-clip--${clip.type}${incompatible ? " [border-color:var(--ab-red)] [outline:2px_solid_var(--ab-red)] arrangement-clip--ghost-incompatible" : ""}`}
      style={style}
      data-testid="clip-drag-ghost"
      data-clip-id={clip.id}
      data-clip-type={clip.type}
      data-start-tick={startTick}
      data-length-ticks={clip.lengthTicks}
      data-incompatible={incompatible ? "true" : "false"}
      aria-hidden="true"
    >
      <div className="flex h-[16px] flex-[0_0_16px] items-center gap-[3px] border-b border-[rgb(25_25_25_/_28%)] px-[4px] text-[10px] leading-none arrangement-clip__head">
        <span
          className="inline-grid h-[11px] w-[11px] flex-none place-items-center border border-[rgb(25_25_25_/_50%)] bg-[rgb(25_25_25_/_22%)] text-[8px] font-bold [font-family:var(--ih-mono)] arrangement-clip__icon"
          aria-hidden="true"
        >
          {clip.type === "midi" ? "M" : "A"}
        </span>
        <span className="flex-[1] overflow-hidden text-ellipsis whitespace-nowrap text-[10px] font-bold arrangement-clip__name">
          {clip.name}
        </span>
      </div>
      <div className="relative min-h-[0] flex-auto p-[1px_2px_2px] text-[var(--clip-text,#191919)] arrangement-clip__body">
        {clip.type === "midi" ? <MidiClipPreview clip={clip} /> : null}
      </div>
    </div>
  );
}
