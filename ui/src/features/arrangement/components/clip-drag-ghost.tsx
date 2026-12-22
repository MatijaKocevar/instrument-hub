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
    "--clip-bg": withAlpha(colour, 0.28),
    "--clip-bg-strong": withAlpha(colour, 0.42),
    "--clip-border": withAlpha(colour, 0.8),
  } as CSSProperties;

  return (
    <div
      className={`cursor-pointer [touch-action:none] [&:active]:cursor-grabbing [.arrangement-lane--silent_&]:opacity-[0.62] absolute top-[6px] bottom-[6px] flex flex-col min-w-[4px] overflow-hidden [border:1px_solid_var(--clip-border)] rounded-[5px] [background:linear-gradient(_180deg,_var(--clip-bg-strong)_0%,_var(--clip-bg)_100%_)] text-[var(--ih-text-bright)] shadow-[0_1px_2px_rgb(0_0_0_/_35%)] text-left [transition:filter_80ms_linear,_box-shadow_80ms_linear] [&:hover]:[filter:brightness(1.13)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent-bright)] [&:focus-visible]:outline-offset-[1px] max-[900px]:top-[5px] max-[900px]:bottom-[5px] motion-reduce:[transition:none] arrangement-clip z-[8] pointer-events-none opacity-[0.85] border-solid shadow-[0_0_0_2px_var(--ih-accent-bright),_0_8px_20px_rgb(0_0_0_/_45%)] arrangement-clip--ghost ${variantClass("arrangement-clip--", clip.type)} arrangement-clip--${clip.type}${incompatible ? " [border-color:#e05d5d] shadow-[0_0_0_2px_#e05d5d,_0_8px_20px_rgb(0_0_0_/_45%)] arrangement-clip--ghost-incompatible" : ""}`}
      style={style}
      data-testid="clip-drag-ghost"
      data-clip-id={clip.id}
      data-clip-type={clip.type}
      data-start-tick={startTick}
      data-length-ticks={clip.lengthTicks}
      data-incompatible={incompatible ? "true" : "false"}
      aria-hidden="true"
    >
      <div className="flex items-center gap-[4px] h-[18px] flex-[0_0_18px] p-[0_5px] [background:linear-gradient(180deg,_rgb(0_0_0_/_20%),_transparent)] text-[10px] leading-[1] arrangement-clip__head">
        <span className="inline-grid [place-items:center] w-[12px] h-[12px] flex-none [border:1px_solid_var(--clip-border)] rounded-[3px] [background:rgb(0_0_0_/_24%)] text-[var(--ih-text-bright)] [font-family:var(--ih-mono)] text-[8px] font-bold arrangement-clip__icon">
          {clip.type === "midi" ? "M" : "A"}
        </span>
        <span className="overflow-hidden flex-[1] text-[var(--ih-text-bright)] text-[10px] font-semibold text-ellipsis whitespace-nowrap arrangement-clip__name">
          {clip.name}
        </span>
      </div>
      <div className="relative flex-auto min-h-[0] p-[1px_2px_2px] text-[rgb(255_255_255_/_78%)] arrangement-clip__body">
        {clip.type === "midi" ? <MidiClipPreview clip={clip} /> : null}
      </div>
    </div>
  );
}
