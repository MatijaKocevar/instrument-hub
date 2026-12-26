import type { ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
} from "../../../api/client";
import { EffectKnob, clampParameter } from "./effect-controls";

interface ReverbControlsProps {
  readonly insert: ControlFxInsert;
  readonly onUpdate?: (update: ControlFxInsertUpdate) => void;
}

export function ReverbControls({
  insert,
  onUpdate,
}: ReverbControlsProps): ReactElement {
  const roomSize = clampParameter(insert.parameters.roomSize, 0, 1, 0.6);
  const damping = clampParameter(insert.parameters.damping, 0, 1, 0.5);
  const width = clampParameter(insert.parameters.width, 0, 1, 1);
  const preDelayMs = clampParameter(insert.parameters.preDelayMs, 0, 200, 0);
  const mix = clampParameter(insert.wet, 0, 1, 1);
  const baseId = `reverb-${String(insert.index)}`;

  const updateParameters = (parameters: Record<string, number>): void => {
    onUpdate?.({ parameters });
  };

  return (
    <section
      className="mt-[2px] pt-[2px] [border-top:1px_solid_var(--ab-line)] instrument__reverb"
      data-testid="fx-reverb"
    >
      <div
        className="flex h-[18px] items-center justify-between gap-[4px] text-[var(--ab-muted)] text-[10px] font-semibold [list-style:none] select-none [&::-webkit-details-marker]:hidden [&::before]:content-['▾'] [&::before]:text-[var(--ab-muted)] [&::before]:text-[9px] instrument__reverb-summary"
        title="Reverb controls"
      >
        <span>Reverb controls</span>
        <span className="text-[var(--ab-text-bright)] [font-family:var(--ih-mono)] text-[9px] tracking-[0.02em] instrument__reverb-summary-state">
          {String(Math.round(roomSize * 100))}%
        </span>
      </div>

      <div className="mt-[3px] flex flex-wrap items-start gap-x-[6px] gap-y-[4px] instrument__reverb-body">
        <EffectKnob
          id={`${baseId}-room`}
          label="Room"
          min={0}
          max={1}
          step={0.01}
          value={roomSize}
          display={`${String(Math.round(roomSize * 100))}%`}
          testId="fx-reverb-room"
          help="Set the reverb room size."
          onChange={(value) => {
            updateParameters({ roomSize: value });
          }}
        />
        <EffectKnob
          id={`${baseId}-damping`}
          label="Damp"
          min={0}
          max={1}
          step={0.01}
          value={damping}
          display={`${String(Math.round(damping * 100))}%`}
          testId="fx-reverb-damping"
          help="Set how much high frequency the reverb damps."
          onChange={(value) => {
            updateParameters({ damping: value });
          }}
        />
        <EffectKnob
          id={`${baseId}-width`}
          label="Width"
          min={0}
          max={1}
          step={0.01}
          value={width}
          display={`${String(Math.round(width * 100))}%`}
          testId="fx-reverb-width"
          help="Set the stereo width of the reverb."
          onChange={(value) => {
            updateParameters({ width: value });
          }}
        />
        <EffectKnob
          id={`${baseId}-predelay`}
          label="Pre-dly"
          min={0}
          max={200}
          step={1}
          value={preDelayMs}
          display={`${String(Math.round(preDelayMs))} ms`}
          testId="fx-reverb-predelay"
          help="Set the reverb pre-delay in milliseconds."
          onChange={(value) => {
            updateParameters({ preDelayMs: value });
          }}
        />
        <EffectKnob
          id={`${baseId}-mix`}
          label="Mix"
          min={0}
          max={1}
          step={0.01}
          value={mix}
          display={`${String(Math.round(mix * 100))}% wet`}
          testId="fx-reverb-mix"
          help="Blend the reverb with the dry signal."
          onChange={(value) => {
            onUpdate?.({ wet: value });
          }}
        />
      </div>
    </section>
  );
}
