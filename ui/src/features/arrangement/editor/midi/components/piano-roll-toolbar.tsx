import type { ReactElement } from "react";

import type { ControlArrangementMidiClip } from "../../../../../api/client";
import type { QuantizeOption } from "../utils/midi-roll-geometry";
import type { ScaleModeId } from "../utils/midi-roll-scale";
import { PianoRollLoopTools } from "./piano-roll-loop-tools";
import { PianoRollQuantizeTools } from "./piano-roll-quantize-tools";
import { PianoRollScaleTools } from "./piano-roll-scale-tools";
import { PianoRollZoomTools } from "./piano-roll-zoom-tools";

interface PianoRollToolbarProps {
  readonly clip: ControlArrangementMidiClip;
  readonly ppq: number;
  readonly loopEnabled: boolean;
  readonly loopLength: number;
  readonly editingLocked: boolean;
  readonly quantizeOptions: readonly QuantizeOption[];
  readonly quantizeGrid: number;
  readonly quantizeDurations: boolean;
  readonly quantizeBusy: boolean;
  readonly notesCount: number;
  readonly scaleEnabled: boolean;
  readonly scaleRoot: number;
  readonly scaleMode: ScaleModeId;
  readonly zoom: number;
  readonly canZoomIn: boolean;
  readonly canZoomOut: boolean;
  readonly onScaleEnabledChange: (enabled: boolean) => void;
  readonly onScaleRootChange: (root: number) => void;
  readonly onScaleModeChange: (mode: ScaleModeId) => void;
  readonly onQuantizeGridChange: (ticks: number) => void;
  readonly onQuantizeDurationsChange: (enabled: boolean) => void;
  readonly onApplyQuantize: () => void;
  readonly onSetLoopLength: (loopLengthTicks: number | null) => void;
  readonly onZoomIn: () => void;
  readonly onZoomOut: () => void;
  readonly onZoomFit: () => void;
  readonly onError: (message: string) => void;
}

export function PianoRollToolbar({
  clip,
  ppq,
  loopEnabled,
  loopLength,
  editingLocked,
  quantizeOptions,
  quantizeGrid,
  quantizeDurations,
  quantizeBusy,
  notesCount,
  scaleEnabled,
  scaleRoot,
  scaleMode,
  zoom,
  canZoomIn,
  canZoomOut,
  onScaleEnabledChange,
  onScaleRootChange,
  onScaleModeChange,
  onQuantizeGridChange,
  onQuantizeDurationsChange,
  onApplyQuantize,
  onSetLoopLength,
  onZoomIn,
  onZoomOut,
  onZoomFit,
  onError,
}: PianoRollToolbarProps): ReactElement {
  return (
    <div
      className="flex min-h-[26px] flex-none flex-wrap items-center gap-x-[6px] gap-y-[2px] border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[6px] py-[2px] midi-piano-roll__toolbar"
      data-testid="piano-roll-toolbar"
      role="toolbar"
      aria-label="Piano roll tools"
    >
      <PianoRollQuantizeTools
        editingLocked={editingLocked}
        options={quantizeOptions}
        grid={quantizeGrid}
        durations={quantizeDurations}
        busy={quantizeBusy}
        notesCount={notesCount}
        onGridChange={onQuantizeGridChange}
        onDurationsChange={onQuantizeDurationsChange}
        onApply={onApplyQuantize}
      />
      <PianoRollLoopTools
        clip={clip}
        loopEnabled={loopEnabled}
        loopLength={loopLength}
        editingLocked={editingLocked}
        onSetLoopLength={onSetLoopLength}
        onError={onError}
      />
      <PianoRollScaleTools
        enabled={scaleEnabled}
        root={scaleRoot}
        mode={scaleMode}
        onEnabledChange={onScaleEnabledChange}
        onRootChange={onScaleRootChange}
        onModeChange={onScaleModeChange}
      />
      <PianoRollZoomTools
        zoom={zoom}
        ppq={ppq}
        canZoomIn={canZoomIn}
        canZoomOut={canZoomOut}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onZoomFit={onZoomFit}
      />
    </div>
  );
}
