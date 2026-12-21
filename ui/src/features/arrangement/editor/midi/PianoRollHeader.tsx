import type { ReactElement } from "react";

import type { ControlArrangementMidiClip } from "../../../../api/client";

interface PianoRollHeaderProps {
  readonly clip: ControlArrangementMidiClip;
  readonly trackName: string;
  readonly notesCount: number;
  readonly sustainCount: number;
  readonly ppq: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly onClose: () => void;
}

function snapSyncLabel(
  snapEnabled: boolean,
  snapTicks: number,
  ppq: number,
): string {
  if (!snapEnabled) return "snap off";

  const candidates: readonly [string, number][] = [
    ["1/4", ppq],
    ["1/8", ppq / 2],
    ["1/16", ppq / 4],
    ["1/32", ppq / 8],
  ];
  const match = candidates.find(
    ([, ticks]) => Math.abs(Math.round(ticks) - snapTicks) < 1,
  );

  return `snap ${match?.[0] ?? `${String(snapTicks)} ticks`} synced`;
}

export function PianoRollHeader({
  clip,
  trackName,
  notesCount,
  sustainCount,
  ppq,
  snapEnabled,
  snapTicks,
  onClose,
}: PianoRollHeaderProps): ReactElement {
  return (
    <header className="midi-piano-roll__header">
      <div className="midi-piano-roll__title-row">
        <span className="midi-piano-roll__badge">MIDI piano roll</span>
        <strong
          className="midi-piano-roll__clip-name"
          data-testid="piano-roll-clip-name"
          title={clip.name}
        >
          {clip.name}
        </strong>
        <span className="midi-piano-roll__meta">
          {trackName} ·{" "}
          <span data-testid="piano-roll-counts">
            {String(notesCount)} notes · {String(sustainCount)} sustain
            preserved
          </span>
        </span>
        <span
          className="midi-piano-roll__sync"
          data-testid="piano-roll-sync-note"
          title="The piano roll has independent zoom and horizontal scroll; bars, beats and snap grid follow the timeline"
        >
          Independent zoom/scroll · {snapSyncLabel(snapEnabled, snapTicks, ppq)}{" "}
          · bars aligned
        </span>
        <button
          type="button"
          className="midi-piano-roll__close"
          data-testid="piano-roll-close"
          aria-label="Close piano roll editor"
          title="Close piano roll (Esc)"
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </header>
  );
}
