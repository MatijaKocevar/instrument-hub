import { useEffect, useRef, type RefObject } from "react";

import type { ControlState } from "../../../api/client";
import type { ConnectionPhase } from "../../../state/types/snapshot";
import * as actions from "../../../state/actions";
import { recordingPhaseOf } from "../../arrangement";

export interface PlaybackShortcutOptions {
  readonly state: ControlState | null;
  readonly phase: ConnectionPhase;
}

const TEXT_INPUT_TYPES = new Set([
  "text",
  "search",
  "email",
  "url",
  "tel",
  "password",
  "number",
  "date",
  "datetime-local",
  "month",
  "time",
  "week",
]);

function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  if (target.isContentEditable) return true;

  const editableHost = target.closest("[contenteditable]");

  if (
    editableHost !== null &&
    editableHost.getAttribute("contenteditable") !== "false"
  )
    return true;

  if (target.tagName === "TEXTAREA" || target.tagName === "SELECT") return true;

  if (
    target.closest(
      "[role='textbox'], [role='searchbox'], [role='combobox']",
    ) !== null
  )
    return true;

  if (target.tagName !== "INPUT") return false;

  const type = (target as HTMLInputElement).type;

  return type.length === 0 || TEXT_INPUT_TYPES.has(type);
}

function isOverlay(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest("[role='dialog'], [role='menu']") !== null
  );
}

function isSpaceKey(event: KeyboardEvent): boolean {
  return event.key === " " || event.code === "Space";
}

function shouldHandleSpace(event: KeyboardEvent): boolean {
  if (event.isComposing) return false;
  if (!isSpaceKey(event)) return false;
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  if (isTextEntry(event.target) || isOverlay(event.target)) return false;

  return true;
}

function engineReady(state: ControlState): boolean {
  const arrangement = state.arrangement;

  return (
    arrangement?.active === true &&
    arrangement.ready === true &&
    arrangement.playbackState !== "error" &&
    arrangement.playbackState !== "warming"
  );
}

function togglePlayback(
  state: ControlState | null,
  phase: ConnectionPhase,
  starting: RefObject<boolean>,
): void {
  if (state === null || phase === "offline") return;

  const transport = state.transport;
  const recordingPhase = recordingPhaseOf(state.recording ?? null, transport);

  if (recordingPhase === "finalizing") return;

  if (recordingPhase === "count-in" || recordingPhase === "recording") {
    void actions.stopRecording();
    return;
  }

  if (transport.playing || transport.countingIn) {
    void actions.updateTransport({ playing: false });
    return;
  }

  if (engineReady(state)) {
    void actions.updateTransport({ playing: true });
    return;
  }

  if (state.arrangement?.active === true || starting.current) return;

  starting.current = true;

  void actions
    .enterArrangement()
    .then((entered) => {
      if (!entered) return;

      const next = actions.getSnapshot().state;

      if (next === null || next.transport.playing || next.transport.countingIn)
        return;

      if (
        recordingPhaseOf(next.recording ?? null, next.transport) ===
        "finalizing"
      )
        return;

      if (engineReady(next)) void actions.updateTransport({ playing: true });
    })
    .finally(() => {
      starting.current = false;
    });
}

export function usePlaybackShortcut(options: PlaybackShortcutOptions): void {
  const latest = useRef(options);
  const starting = useRef(false);

  latest.current = options;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || !shouldHandleSpace(event)) return;

      event.preventDefault();
      event.stopPropagation();
      togglePlayback(latest.current.state, latest.current.phase, starting);
    };

    const onKeyUp = (event: KeyboardEvent): void => {
      if (!shouldHandleSpace(event)) return;

      event.preventDefault();
      event.stopPropagation();
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);

    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, []);
}
