import type { ReactElement } from "react";

import type { ControlArrangementMidiClip } from "../../../../../api/client";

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
    <header className="flex h-[24px] flex-none items-center border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[8px] midi-piano-roll__header">
      <div className="flex min-w-[0] items-center gap-[6px] midi-piano-roll__title-row">
        <span className="flex-none whitespace-nowrap border border-[var(--ab-line)] bg-[var(--ab-row)] px-[4px] text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--ab-orange)] midi-piano-roll__badge">
          MIDI piano roll
        </span>
        <strong
          className="max-w-[260px] overflow-hidden text-ellipsis whitespace-nowrap text-[11px] font-bold text-[var(--ab-text-bright)] max-[900px]:max-w-[160px] midi-piano-roll__clip-name"
          data-testid="piano-roll-clip-name"
          title={clip.name}
        >
          {clip.name}
        </strong>
        <span className="whitespace-nowrap text-[9px] text-[var(--ab-muted)] midi-piano-roll__meta">
          {trackName} ·{" "}
          <span data-testid="piano-roll-counts">
            {String(notesCount)} notes · {String(sustainCount)} sustain
            preserved
          </span>
        </span>
        <span
          className="whitespace-nowrap text-[8px] text-[var(--ab-dim)] [font-family:var(--ih-mono)] max-[1200px]:hidden midi-piano-roll__sync"
          data-testid="piano-roll-sync-note"
          title="The piano roll has independent zoom and horizontal scroll; bars, beats and snap grid follow the timeline"
        >
          Independent zoom/scroll · {snapSyncLabel(snapEnabled, snapTicks, ppq)}{" "}
          · bars aligned
        </span>
        <button
          type="button"
          className="ml-[auto] h-[20px] flex-none border border-[var(--ab-line-soft)] bg-[var(--ab-row)] px-[7px] text-[10px] font-semibold leading-none text-[var(--ab-text)] hover:border-[var(--ab-orange)] hover:text-[var(--ab-text-bright)] focus-visible:outline-1 focus-visible:outline-[var(--ab-orange)] midi-piano-roll__close"
          data-testid="piano-roll-close"
          aria-label="Close piano roll editor"
          title="Close piano roll (Esc)"
          data-help="Close the clip editor and return to the Instrument panel."
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </header>
  );
}
