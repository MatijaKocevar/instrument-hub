import type { ArrangementClipPatch } from "../../../api/arrangement";
import type { ControlArrangementClip } from "../../../api/client";

export interface TrimPlan {
  readonly previewClip: ControlArrangementClip;
  readonly patch: ArrangementClipPatch;
  readonly guideTick: number;
  readonly changed: boolean;
}
