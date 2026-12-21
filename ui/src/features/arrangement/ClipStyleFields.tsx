import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../api/arrangement";
import type { ControlArrangementClip } from "../../api/client";
import { safeClipColour } from "./arrangementModel";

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
      <div className="clip-field clip-field--row">
        <span className="clip-field__label">Colour</span>
        <input
          className="clip-colour-input"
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
          className="clip-colour-value"
          data-testid="clip-inspector-colour-value"
        >
          {colour}
        </span>
        <div
          className="clip-colour-presets"
          role="group"
          aria-label="Colour presets"
        >
          {COLOUR_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`clip-colour-swatch${preset === colour ? " clip-colour-swatch--active" : ""}`}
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

      <div className="clip-field clip-field--row">
        <span className="clip-field__label">Mute</span>
        <button
          type="button"
          className={`clip-toggle${clip.muted ? " clip-toggle--on" : ""}`}
          data-testid="clip-inspector-mute"
          aria-pressed={clip.muted}
          disabled={editingLocked}
          onClick={() => {
            void onUpdateClip(clip.id, { muted: !clip.muted });
          }}
        >
          {clip.muted ? "Muted" : "Audible"}
        </button>
        <span className="clip-field__hint">
          {clip.type === "midi" ? "MIDI clip" : "Audio clip"}
        </span>
      </div>
    </>
  );
}
