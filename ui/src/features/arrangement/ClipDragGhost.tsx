import type { CSSProperties, ReactElement } from "react";

import type { ControlArrangementClip } from "../../api/client";
import { safeClipColour, withAlpha } from "./arrangementModel";
import { MidiClipPreview } from "./MidiClipPreview";
import { tickToPx } from "./timelineModel";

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
      className={`arrangement-clip arrangement-clip--ghost arrangement-clip--${clip.type}${incompatible ? " arrangement-clip--ghost-incompatible" : ""}`}
      style={style}
      data-testid="clip-drag-ghost"
      data-clip-id={clip.id}
      data-clip-type={clip.type}
      data-start-tick={startTick}
      data-length-ticks={clip.lengthTicks}
      data-incompatible={incompatible ? "true" : "false"}
      aria-hidden="true"
    >
      <div className="arrangement-clip__head">
        <span className="arrangement-clip__icon">
          {clip.type === "midi" ? "M" : "A"}
        </span>
        <span className="arrangement-clip__name">{clip.name}</span>
      </div>
      <div className="arrangement-clip__body">
        {clip.type === "midi" ? <MidiClipPreview clip={clip} /> : null}
      </div>
    </div>
  );
}
