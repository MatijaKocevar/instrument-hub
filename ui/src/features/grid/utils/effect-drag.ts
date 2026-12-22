import type {
  ControlFxInsertRequest,
  ControlPlugin,
} from "../../../api/client";
import {
  BUILTIN_INSERT_TYPES,
  DRIVE_PRESETS,
  effectPlugins,
  insertRequestForBuiltin,
  insertRequestForDrivePreset,
  insertRequestForPlugin,
  insertRequestForTuner,
  type BuiltinInsertType,
} from "../../instrument";

export type EffectDragKind = "builtin" | "drive" | "tuner" | "plugin";

export interface EffectDragPayload {
  readonly kind: EffectDragKind;
  readonly id: string;
}

export function encodeEffectDrag(payload: EffectDragPayload): string {
  return JSON.stringify(payload);
}

export function decodeEffectDrag(text: string): EffectDragPayload | null {
  if (text.length === 0) return null;

  let value: unknown;

  try {
    value = JSON.parse(text) as unknown;
  } catch {
    return null;
  }

  if (value === null || typeof value !== "object") return null;

  const record = value as Record<string, unknown>;
  const kind = record.kind;
  const id = record.id;

  if (
    (kind !== "builtin" &&
      kind !== "drive" &&
      kind !== "tuner" &&
      kind !== "plugin") ||
    typeof id !== "string" ||
    id.length === 0
  )
    return null;

  return { kind, id };
}

export function insertRequestForEffect(
  payload: EffectDragPayload,
  existingIds: readonly string[],
  plugins: readonly ControlPlugin[],
): ControlFxInsertRequest | null {
  if (payload.kind === "tuner") return insertRequestForTuner(existingIds);

  if (payload.kind === "builtin") {
    if (!(BUILTIN_INSERT_TYPES as readonly string[]).includes(payload.id))
      return null;

    return insertRequestForBuiltin(payload.id as BuiltinInsertType);
  }

  if (payload.kind === "drive") {
    const preset = DRIVE_PRESETS.find((candidate) => candidate.id === payload.id);

    return preset === undefined
      ? null
      : insertRequestForDrivePreset(preset, existingIds);
  }

  const plugin = effectPlugins(plugins).find(
    (candidate) => candidate.id === payload.id,
  );

  return plugin === undefined ? null : insertRequestForPlugin(plugin);
}

export const EFFECT_DROP_EVENT = "ihub:effect-drop";

export function startEffectPointerDrag(
  event: PointerEvent,
  payload: EffectDragPayload,
  label: string,
): void {
  if (event.button !== 0) return;

  event.preventDefault();

  const startX = event.clientX;
  const startY = event.clientY;
  let dragging = false;
  let ghost: HTMLDivElement | null = null;
  let over: Element | null = null;

  const clearOver = (): void => {
    over?.removeAttribute("data-effect-drop-over");
    over = null;
  };

  const cleanup = (): void => {
    clearOver();
    ghost?.remove();
    ghost = null;
    document.body.style.cursor = "";
    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("pointerup", onUp, true);
    window.removeEventListener("pointercancel", onCancel, true);
  };

  const onMove = (move: PointerEvent): void => {
    if (!dragging) {
      if (Math.hypot(move.clientX - startX, move.clientY - startY) < 5)
        return;

      dragging = true;
      document.body.style.cursor = "grabbing";
      ghost = document.createElement("div");
      ghost.textContent = label;
      ghost.style.cssText =
        "position:fixed;z-index:9999;pointer-events:none;padding:4px 8px;border:1px solid var(--ih-border-strong);border-radius:6px;background:var(--ih-panel);color:var(--ih-text-bright);font:12px Inter,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.45);opacity:.95;";
      document.body.appendChild(ghost);
    }

    move.preventDefault();

    if (ghost !== null) {
      ghost.style.left = `${move.clientX + 10}px`;
      ghost.style.top = `${move.clientY + 10}px`;
    }

    const target =
      document
        .elementFromPoint(move.clientX, move.clientY)
        ?.closest("[data-effect-drop-target]") ?? null;

    if (target === over) return;

    clearOver();
    over = target;
    over?.setAttribute("data-effect-drop-over", "true");
  };

  const onUp = (): void => {
    const wasDragging = dragging;
    const target = over;
    cleanup();

    if (!wasDragging || target === null) return;

    target.dispatchEvent(
      new CustomEvent<EffectDragPayload>(EFFECT_DROP_EVENT, {
        detail: payload,
        bubbles: true,
      }),
    );
  };

  const onCancel = (): void => {
    cleanup();
  };

  window.addEventListener("pointermove", onMove, {
    capture: true,
    passive: false,
  });
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onCancel, true);
}
