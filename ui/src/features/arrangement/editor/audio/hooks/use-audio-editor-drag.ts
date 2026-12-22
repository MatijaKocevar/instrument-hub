import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import type { ArrangementClipPatch } from "../../../../../api/arrangement";
import type { ControlArrangementAudioClip } from "../../../../../api/client";
import { snapTickToGrid } from "../../../utils/snap";
import { trimAudio } from "../../../utils/trim-audio";

export type AudioDragMode = "trim-start" | "trim-end" | "fade-in" | "fade-out";

export interface AudioEditorDragController {
  readonly dragMode: AudioDragMode | null;
  readonly draftClip: ControlArrangementAudioClip | null;
  readonly guideTick: number | null;
  readonly beginTrimStart: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly beginTrimEnd: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly beginFadeIn: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly beginFadeOut: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly cancelDrag: () => boolean;
}

interface UseAudioEditorDragOptions {
  readonly clip: ControlArrangementAudioClip;
  readonly assetLengthSamples: number | null;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly guardEdit: () => boolean;
  readonly onCommitPatch: (patch: ArrangementClipPatch) => Promise<boolean>;
}

interface DragSession {
  readonly kind: AudioDragMode;
  readonly clip: ControlArrangementAudioClip;
  readonly startX: number;
  readonly ppq: number;
  readonly pixelsPerQuarter: number;
  readonly snapEnabled: boolean;
  readonly snapTicks: number;
  readonly assetLengthSamples: number | null;
  draftClip: ControlArrangementAudioClip | null;
  patch: ArrangementClipPatch | null;
  guideTick: number | null;
}

export function useAudioEditorDrag(
  options: UseAudioEditorDragOptions,
): AudioEditorDragController {
  const latest = useRef(options);
  const sessionRef = useRef<DragSession | null>(null);
  const [dragMode, setDragMode] = useState<AudioDragMode | null>(null);
  const [draftClip, setDraftClip] =
    useState<ControlArrangementAudioClip | null>(null);
  const [guideTick, setGuideTick] = useState<number | null>(null);

  latest.current = options;

  const clearStates = useCallback((): void => {
    setDragMode(null);
    setDraftClip(null);
    setGuideTick(null);
  }, []);

  const cancelDrag = useCallback((): boolean => {
    if (sessionRef.current === null) return false;

    sessionRef.current = null;
    clearStates();
    return true;
  }, [clearStates]);

  const begin = useCallback(
    (kind: AudioDragMode, event: ReactPointerEvent<HTMLElement>): void => {
      if (event.button !== 0) return;

      event.preventDefault();
      event.stopPropagation();
      const current = latest.current;

      if (!current.guardEdit()) return;

      sessionRef.current = {
        kind,
        clip: current.clip,
        startX: event.clientX,
        ppq: current.ppq,
        pixelsPerQuarter: current.pixelsPerQuarter,
        snapEnabled: current.snapEnabled,
        snapTicks: current.snapTicks,
        assetLengthSamples: current.assetLengthSamples,
        draftClip: null,
        patch: null,
        guideTick: null,
      };
      setDraftClip(null);
      setGuideTick(null);
      setDragMode(kind);
    },
    [],
  );

  const beginTrimStart = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      begin("trim-start", event);
    },
    [begin],
  );
  const beginTrimEnd = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      begin("trim-end", event);
    },
    [begin],
  );
  const beginFadeIn = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      begin("fade-in", event);
    },
    [begin],
  );
  const beginFadeOut = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      begin("fade-out", event);
    },
    [begin],
  );

  useEffect(() => {
    const applyDraft = (
      session: DragSession,
      nextClip: ControlArrangementAudioClip | null,
      nextPatch: ArrangementClipPatch | null,
      nextGuideTick: number | null,
    ): void => {
      session.draftClip = nextClip;
      session.patch = nextPatch;
      session.guideTick = nextGuideTick;
      setDraftClip(nextClip);
      setGuideTick(nextGuideTick);
    };

    const onPointerMove = (event: PointerEvent): void => {
      const session = sessionRef.current;

      if (session === null) return;

      const deltaTicks =
        ((event.clientX - session.startX) /
          Math.max(1, session.pixelsPerQuarter)) *
        session.ppq;
      const snap = { enabled: session.snapEnabled, ticks: session.snapTicks };

      if (session.kind === "trim-start" || session.kind === "trim-end") {
        const edge = session.kind === "trim-start" ? "start" : "end";
        const originTick =
          edge === "start"
            ? session.clip.startTick
            : session.clip.startTick + session.clip.lengthTicks;
        const plan = trimAudio(
          session.clip,
          edge,
          originTick + deltaTicks,
          snap,
          session.assetLengthSamples,
        );

        if (plan.changed)
          applyDraft(
            session,
            plan.previewClip as ControlArrangementAudioClip,
            plan.patch,
            plan.guideTick,
          );
        else applyDraft(session, null, null, null);

        return;
      }

      const rawAbsoluteTick =
        session.kind === "fade-in"
          ? session.clip.startTick + session.clip.fadeInTicks + deltaTicks
          : session.clip.startTick +
            session.clip.lengthTicks -
            session.clip.fadeOutTicks +
            deltaTicks;
      const snapped = snapTickToGrid(
        rawAbsoluteTick,
        session.snapTicks,
        session.snapEnabled,
      );

      if (session.kind === "fade-in") {
        const value = Math.min(
          session.clip.lengthTicks - session.clip.fadeOutTicks,
          Math.max(0, Math.round(snapped - session.clip.startTick)),
        );

        if (value === session.clip.fadeInTicks) {
          applyDraft(session, null, null, null);
          return;
        }

        applyDraft(
          session,
          { ...session.clip, fadeInTicks: value },
          { fadeInTicks: value },
          session.clip.startTick + value,
        );
        return;
      }

      const value = Math.min(
        session.clip.lengthTicks - session.clip.fadeInTicks,
        Math.max(
          0,
          Math.round(
            session.clip.startTick + session.clip.lengthTicks - snapped,
          ),
        ),
      );

      if (value === session.clip.fadeOutTicks) {
        applyDraft(session, null, null, null);
        return;
      }

      applyDraft(
        session,
        { ...session.clip, fadeOutTicks: value },
        { fadeOutTicks: value },
        session.clip.startTick + session.clip.lengthTicks - value,
      );
    };

    const onPointerUp = (): void => {
      const session = sessionRef.current;

      if (session === null) return;

      sessionRef.current = null;
      clearStates();

      if (session.patch !== null && session.draftClip !== null)
        void latest.current.onCommitPatch(session.patch);
    };

    const onPointerCancel = (): void => {
      if (sessionRef.current === null) return;

      sessionRef.current = null;
      clearStates();
    };

    const onKeyDown = (event: KeyboardEvent): void => {
      if (
        event.key !== "Escape" ||
        sessionRef.current === null ||
        event.defaultPrevented
      )
        return;

      event.preventDefault();
      event.stopPropagation();
      sessionRef.current = null;
      clearStates();
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [clearStates]);

  return {
    dragMode,
    draftClip,
    guideTick,
    beginTrimStart,
    beginTrimEnd,
    beginFadeIn,
    beginFadeOut,
    cancelDrag,
  };
}
