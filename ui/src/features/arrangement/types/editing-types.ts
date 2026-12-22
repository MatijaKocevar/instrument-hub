import type { ControlArrangementClip } from "../../../api/client";
import type { ClipDragMode } from "../utils/clip-drag";

export interface DragPreviewState {
  readonly mode: ClipDragMode;
  readonly clipId: string;
  readonly clipIds: readonly string[];
  readonly originTrackId: string;
  readonly targetTrackId: string;
  readonly startTick: number;
  readonly lengthTicks: number;
  readonly deltaTicks: number;
  readonly guideTick: number;
  readonly snapGuide: boolean;
  readonly hoveredTrackId: string | null;
  readonly hoveredCompatible: boolean | null;
  readonly blocked: boolean;
  readonly previewClip: ControlArrangementClip | null;
}

export interface MarqueeRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface ClipContextMenuState {
  readonly x: number;
  readonly y: number;
  readonly clipId: string | null;
  readonly trackId: string;
  readonly tick: number;
}

export interface EditNotice {
  readonly id: number;
  readonly kind: "error" | "info";
  readonly text: string;
}
