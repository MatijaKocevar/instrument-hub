import type { ReactElement } from "react";

import { useEffectDropTarget, type EffectDragPayload } from "../../grid";

interface EffectDropZoneProps {
  readonly onDrop?: (payload: EffectDragPayload) => void;
}

export function EffectDropZone({ onDrop }: EffectDropZoneProps): ReactElement {
  const dropRef = useEffectDropTarget<HTMLDivElement>((payload) => {
    onDrop?.(payload);
  });

  return (
    <div
      ref={dropRef}
      className="flex flex-none w-[140px] h-full min-h-0 flex-col items-center justify-center gap-[3px] p-[6px] [border:1px_dashed_var(--ab-line-soft)] [background:var(--ab-stage)] text-center text-[var(--ab-dim)] transition-colors [&[data-effect-drop-over=true]]:[border-color:var(--ab-orange-bright)] [&[data-effect-drop-over=true]]:[background:var(--ab-orange-soft)] [&[data-effect-drop-over=true]]:text-[var(--ab-orange-bright)] effect-drop-zone"
      data-testid="fx-drop-zone"
      data-effect-drop-target="true"
      data-help="Drag an effect from the browser and drop it here to add it to the chain."
      title="Drop effect here"
    >
      <span className="text-[11px] leading-[1]" aria-hidden="true">
        ＋
      </span>
      <span className="text-[10px] font-semibold uppercase leading-[1.2] tracking-[0.04em]">
        Drop effect here
      </span>
    </div>
  );
}
