import type { ReactElement } from "react";

import { pad2 } from "./format";
import type { RemotePatch } from "./model";

export interface TrackButtonProps {
  readonly patch: RemotePatch;
  readonly index: number;
  readonly armed: boolean;
  readonly onSelect: ((slot: number) => void) | undefined;
}

export function TrackButton({
  patch,
  index,
  armed,
  onSelect,
}: TrackButtonProps): ReactElement {
  const label =
    patch.instrumentName === patch.name
      ? patch.name
      : `${patch.name}, ${patch.instrumentName}`;

  return (
    <button
      className={`remote__track${armed ? " remote__track--armed" : ""}`}
      type="button"
      data-testid="remote-track"
      data-slot={patch.slot}
      data-armed={armed ? "true" : "false"}
      aria-label={label}
      aria-pressed={armed}
      onClick={
        onSelect === undefined
          ? undefined
          : () => {
              onSelect(patch.slot);
            }
      }
    >
      <span className="remote__track-index">{pad2(index + 1)}</span>
      <span className="remote__track-name">{patch.name}</span>
      {patch.instrumentName === patch.name ? null : (
        <span className="remote__track-sub">{patch.instrumentName}</span>
      )}
    </button>
  );
}
