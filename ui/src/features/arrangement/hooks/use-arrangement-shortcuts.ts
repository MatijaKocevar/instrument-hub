import { useEffect, useRef } from "react";

import type { TimelineViewportModel } from "./use-timeline-viewport";

interface ArrangementShortcutsOptions {
  readonly transportPresent: boolean;
  readonly shortcutsOpen: boolean;
  readonly viewport: TimelineViewportModel;
  readonly editingLocked: boolean;
  readonly hasSelection: boolean;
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
  readonly onDeleteSelection: () => void;
  readonly onDuplicateSelection: () => void;
  readonly onCopySelection: () => void;
  readonly onPaste: () => void;
  readonly onSplitSelection: () => void;
  readonly onCancelInteraction: () => boolean;
  readonly onBlockedEdit: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  const tag = target.tagName;

  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;

  if (target.isContentEditable) return true;

  return target.closest("[contenteditable='true']") !== null;
}

function isInside(target: EventTarget | null, selector: string): boolean {
  return target instanceof Element && target.closest(selector) !== null;
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  return isInside(
    target,
    "button, a[href], summary, [role='button'], [role='menuitem'], [role='slider'], [role='checkbox'], [role='radio'], [role='tab']",
  );
}

const EDITOR_SELECTOR =
  '[data-testid="piano-roll"], [data-testid="audio-waveform-editor"]';
const MENU_OR_DIALOG_SELECTOR =
  '[role="menu"], [role="dialog"][aria-modal="true"]';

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

      if (state.shortcutsOpen) {
        if (event.key === "?" && !event.repeat) {
          event.preventDefault();
          state.onToggleShortcuts();
        }

        return;
      }

      if (isInside(event.target, MENU_OR_DIALOG_SELECTOR)) return;

      const inEditor = isInside(event.target, EDITOR_SELECTOR);
      const modifier = event.metaKey || event.ctrlKey;

      if (modifier) {
        if (event.altKey) return;

        const key = event.key.toLowerCase();

        if (
          inEditor &&
          (key === "d" || key === "c" || key === "v" || key === "e")
        )
          return;

        if (
          key === "z" ||
          key === "y" ||
          key === "d" ||
          key === "e" ||
          key === "v"
        ) {
          if (state.editingLocked) {
            event.preventDefault();
            state.onBlockedEdit();
            return;
          }
        }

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
          return;
        }

        if (key === "d") {
          event.preventDefault();

          if (state.hasSelection) state.onDuplicateSelection();

          return;
        }

        if (key === "c") {
          if (!state.hasSelection) return;

          event.preventDefault();
          state.onCopySelection();
          return;
        }

        if (key === "v") {
          event.preventDefault();
          state.onPaste();
          return;
        }

        if (key === "e") {
          event.preventDefault();

          if (state.hasSelection) state.onSplitSelection();

          return;
        }

        return;
      }

      if (event.altKey || event.repeat) return;

      if (event.key === "Escape") {
        if (inEditor) return;

        if (state.onCancelInteraction()) event.preventDefault();

        return;
      }

      if (inEditor && (event.key === "Delete" || event.key === "Backspace"))
        return;

      if (event.key === " " && isInteractiveTarget(event.target)) return;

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
        case "Delete":
        case "Backspace":
          if (!state.hasSelection) return;

          event.preventDefault();

          if (state.editingLocked) state.onBlockedEdit();
          else state.onDeleteSelection();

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
