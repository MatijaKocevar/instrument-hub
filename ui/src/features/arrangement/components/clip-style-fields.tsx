import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../../api/arrangement";
import type { ControlArrangementClip } from "../../../api/client";
import { safeClipColour } from "../utils/arrangement-model";

const COLOUR_PRESETS = [
  "#5a6478",
  "#d96161",
  "#d6a63c",
  "#79bc79",
  "#78a8c8",
  "#b08ad6",
];

interface ClipStyleFieldsProps {
  readonly clip: ControlArrangementClip;
  readonly editingLocked: boolean;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
}

export function ClipStyleFields({
  clip,
  editingLocked,
  onUpdateClip,
}: ClipStyleFieldsProps): ReactElement {
  const colour = safeClipColour(clip.colour, "#5a6478");

  return (
    <>
      <div className="flex flex-col gap-[2px] min-w-[0] clip-field flex-row items-center gap-[6px] clip-field--row">
        <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
          Colour
        </span>
        <input
          className="w-[30px] h-[24px] p-[0] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:transparent] cursor-pointer clip-colour-input"
          data-testid="clip-inspector-colour"
          type="color"
          value={colour}
          disabled={editingLocked}
          aria-label="Clip colour"
          onChange={(event) => {
            void onUpdateClip(clip.id, { colour: event.currentTarget.value });
          }}
        />
        <span
          className="text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[9px] clip-colour-value"
          data-testid="clip-inspector-colour-value"
        >
          {colour}
        </span>
        <div
          className="flex flex-wrap gap-[3px] ml-[auto] clip-colour-presets"
          role="group"
          aria-label="Colour presets"
        >
          {COLOUR_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`w-[13px] h-[13px] p-[0] [border:1px_solid_rgb(0_0_0_/_45%)] rounded-[3px] cursor-pointer [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed clip-colour-swatch${preset === colour ? " [outline:1px_solid_var(--ih-accent-bright)] outline-offset-[1px] clip-colour-swatch--active" : ""}`}
              style={{ background: preset }}
              data-testid={`clip-inspector-colour-${preset.slice(1)}`}
              aria-label={`Set colour ${preset}`}
              disabled={editingLocked}
              onClick={() => {
                void onUpdateClip(clip.id, { colour: preset });
              }}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-[2px] min-w-[0] clip-field flex-row items-center gap-[6px] clip-field--row">
        <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
          Mute
        </span>
        <button
          type="button"
          className={`min-h-[24px] p-[2px_8px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed clip-toggle${clip.muted ? " [border-color:rgb(224_160_60_/_65%)] [background:rgb(224_160_60_/_14%)] text-[#f0cd8e] clip-toggle--on" : ""}`}
          data-testid="clip-inspector-mute"
          aria-pressed={clip.muted}
          disabled={editingLocked}
          onClick={() => {
            void onUpdateClip(clip.id, { muted: !clip.muted });
          }}
        >
          {clip.muted ? "Muted" : "Audible"}
        </button>
        <span className="overflow-hidden text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-ellipsis whitespace-nowrap clip-field__hint">
          {clip.type === "midi" ? "MIDI clip" : "Audio clip"}
        </span>
      </div>
    </>
  );
}
