import { useEffect, useRef } from "react";

import type { TimelineViewportModel } from "./useTimelineViewport";

interface ArrangementShortcutsOptions {
  readonly transportPresent: boolean;
  readonly shortcutsOpen: boolean;
  readonly viewport: TimelineViewportModel;
  readonly onTogglePlay: () => void;
  readonly onRewind: () => void;
  readonly onToggleRecord: () => void;
  readonly onToggleLoop: () => void;
  readonly onToggleSnap: () => void;
  readonly onToggleFollow: () => void;
  readonly onToggleShortcuts: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  const tag = target.tagName;

  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;

  if (target.isContentEditable) return true;

  return target.closest("[contenteditable='true']") !== null;
}

export function useArrangementShortcuts(
  options: ArrangementShortcutsOptions,
): void {
  const latest = useRef(options);

  latest.current = options;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const state = latest.current;

      if (event.defaultPrevented) return;
      if (isEditableTarget(event.target)) return;

      const modifier = event.metaKey || event.ctrlKey;

      if (modifier) {
        if (event.altKey) return;

        const key = event.key.toLowerCase();

        if (key === "z") {
          if (event.shiftKey) {
            if (!state.canRedo) return;

            event.preventDefault();
            state.onRedo();
          } else {
            if (!state.canUndo) return;

            event.preventDefault();
            state.onUndo();
          }

          return;
        }

        if (key === "y") {
          if (!state.canRedo) return;

          event.preventDefault();
          state.onRedo();
        }

        return;
      }

      if (event.altKey || event.repeat) return;

      if (state.shortcutsOpen) {
        if (event.key === "?") {
          event.preventDefault();
          state.onToggleShortcuts();
        }

        return;
      }

      switch (event.key) {
        case " ":
          if (!state.transportPresent) return;

          event.preventDefault();
          state.onTogglePlay();
          return;
        case "Home":
          if (!state.transportPresent) return;

          event.preventDefault();
          state.onRewind();
          return;
        case "r":
        case "R":
          if (!state.transportPresent) return;

          event.preventDefault();
          state.onToggleRecord();
          return;
        case "l":
        case "L":
          if (!state.transportPresent) return;

          event.preventDefault();
          state.onToggleLoop();
          return;
        case "f":
        case "F":
          event.preventDefault();
          state.onToggleFollow();
          return;
        case "g":
        case "G":
          event.preventDefault();
          state.onToggleSnap();
          return;
        case "+":
        case "=":
          event.preventDefault();
          state.viewport.zoomIn();
          return;
        case "-":
        case "_":
          event.preventDefault();
          state.viewport.zoomOut();
          return;
        case "0":
          event.preventDefault();
          state.viewport.resetZoom();
          return;
        case "?":
          event.preventDefault();
          state.onToggleShortcuts();
          return;
        default:
          return;
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
}
