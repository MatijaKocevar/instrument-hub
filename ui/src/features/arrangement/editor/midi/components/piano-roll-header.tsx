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
    <header className="flex-none p-[6px_10px_4px] [background:linear-gradient(180deg,_#2c2c2c_0%,_#272727_100%)] midi-piano-roll__header">
      <div className="flex flex-wrap items-center gap-[5px_8px] min-w-[0] midi-piano-roll__title-row">
        <span className="flex-none p-[1px_6px] [border:1px_solid_rgb(224_160_60_/_55%)] rounded-[999px] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] text-[9px] font-bold tracking-[0.08em] uppercase whitespace-nowrap midi-piano-roll__badge">
          MIDI piano roll
        </span>
        <strong
          className="overflow-hidden max-w-[260px] text-[var(--ih-text-bright)] text-[13px] font-semibold text-ellipsis whitespace-nowrap max-[900px]:max-w-[160px] midi-piano-roll__clip-name"
          data-testid="piano-roll-clip-name"
          title={clip.name}
        >
          {clip.name}
        </strong>
        <span className="text-[var(--ih-muted)] text-[10px] whitespace-nowrap midi-piano-roll__meta">
          {trackName} ·{" "}
          <span data-testid="piano-roll-counts">
            {String(notesCount)} notes · {String(sustainCount)} sustain
            preserved
          </span>
        </span>
        <span
          className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] whitespace-nowrap max-[900px]:hidden midi-piano-roll__sync"
          data-testid="piano-roll-sync-note"
          title="The piano roll has independent zoom and horizontal scroll; bars, beats and snap grid follow the timeline"
        >
          Independent zoom/scroll · {snapSyncLabel(snapEnabled, snapTicks, ppq)}{" "}
          · bars aligned
        </span>
        <button
          type="button"
          className="min-h-[24px] ml-[auto] p-[2px_9px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover]:[border-color:var(--ih-accent)] [&:hover]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] midi-piano-roll__close"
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
