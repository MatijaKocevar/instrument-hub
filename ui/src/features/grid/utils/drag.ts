export const EFFECT_DRAG_MIME = "application/x-instrument-hub-effect";

export function hasEffectDrag(dataTransfer: DataTransfer): boolean {
  return Array.from(dataTransfer.types).includes(EFFECT_DRAG_MIME);
}
