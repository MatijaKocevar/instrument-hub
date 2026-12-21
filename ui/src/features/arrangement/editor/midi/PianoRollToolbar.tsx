import type { ReactElement } from "react";

import type { ControlArrangementMidiClip } from "../../../../api/client";
import type { QuantizeOption } from "./midiRollGeometry";
import { PianoRollLoopTools } from "./PianoRollLoopTools";
import { PianoRollQuantizeTools } from "./PianoRollQuantizeTools";
import { PianoRollZoomTools } from "./PianoRollZoomTools";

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
  readonly zoom: number;
  readonly canZoomIn: boolean;
  readonly canZoomOut: boolean;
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
  zoom,
  canZoomIn,
  canZoomOut,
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
      className="midi-piano-roll__toolbar"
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
