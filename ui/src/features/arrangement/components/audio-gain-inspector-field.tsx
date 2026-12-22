import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../../api/arrangement";
import type { ControlArrangementAudioClip } from "../../../api/client";
import { gainPatchFor, parseNumericField } from "../utils/clip-fields";
import { useSyncedDraft } from "../hooks/use-synced-draft";

interface AudioGainInspectorFieldProps {
  readonly clip: ControlArrangementAudioClip;
  readonly editingLocked: boolean;
  readonly onError: (message: string) => void;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
}

export function AudioGainInspectorField({
  clip,
  editingLocked,
  onError,
  onUpdateClip,
}: AudioGainInspectorFieldProps): ReactElement {
  const [gainDraft, setGainDraft] = useSyncedDraft(
    String(clip.gainDb),
    `${clip.id}:gain`,
  );

  const commitGain = (): void => {
    if (editingLocked) return;

    const value = parseNumericField(gainDraft);

    if (value === null) {
      onError("Gain must be a number in dB");
      return;
    }

    const result = gainPatchFor(clip, value);

    if (result.error !== null) {
      onError(result.error);
      return;
    }

    onError("");

    if (result.patch !== null) void onUpdateClip(clip.id, result.patch);
  };

  return (
    <label className="flex flex-col gap-[2px] min-w-[0] clip-field">
      <span className="text-[var(--ih-muted)] text-[9px] font-bold tracking-[0.05em] uppercase whitespace-nowrap clip-field__label">
        Gain (dB)
      </span>
      <input
        className="min-w-[0] h-[25px] p-[2px_6px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[11px] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[1px] [&:disabled]:opacity-[0.5] [&:disabled]:cursor-not-allowed clip-field__input"
        data-testid="clip-inspector-gain"
        type="number"
        min={-60}
        max={24}
        step={0.1}
        value={gainDraft}
        disabled={editingLocked}
        onChange={(event) => {
          setGainDraft(event.currentTarget.value);
        }}
        onBlur={commitGain}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          } else if (event.key === "Escape") {
            setGainDraft(String(clip.gainDb));
            event.currentTarget.blur();
          }
        }}
      />
      <span className="overflow-hidden text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] text-ellipsis whitespace-nowrap clip-field__hint">
        −60 dB to +24 dB · linear ×{Math.pow(10, clip.gainDb / 20).toFixed(2)}
      </span>
    </label>
  );
}
