import type { ReactElement } from "react";

import {
  useEffectDropTarget,
  type EffectDragPayload,
} from "../../grid";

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
      className="flex flex-none w-[180px] h-full min-h-0 flex-col items-center justify-center gap-[4px] p-[10px] [border:1px_dashed_var(--ih-border-strong)] rounded-[var(--ih-radius)] [background:var(--ih-inset)] text-center text-[var(--ih-dim)] transition-colors [&[data-effect-drop-over=true]]:[border-color:var(--ih-accent-bright)] [&[data-effect-drop-over=true]]:[background:var(--ih-accent-soft)] [&[data-effect-drop-over=true]]:text-[var(--ih-accent-bright)] effect-drop-zone"
      data-testid="fx-drop-zone"
      data-effect-drop-target="true"
    >
      <span className="text-[18px] leading-[1]" aria-hidden="true">
        ＋
      </span>
      <span className="text-[12px] font-semibold uppercase tracking-[0.08em]">
        Drop effect here
      </span>
    </div>
  );
}
