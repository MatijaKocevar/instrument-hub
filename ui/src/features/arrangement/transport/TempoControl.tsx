import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactElement } from "react";

import {
  MAX_BPM,
  MIN_BPM,
  TEMPO_LOCKED_MESSAGE,
  clampBpm,
  formatBpm,
  parseBpm,
} from "./transportModel";

interface TempoControlProps {
  readonly bpm: number;
  readonly locked: boolean;
  readonly disabled: boolean;
  readonly onCommit: (bpm: number) => Promise<boolean>;
  readonly onTap: () => Promise<boolean>;
}

interface DragState {
  readonly startY: number;
  readonly startBpm: number;
  last: number;
}

export function TempoControl({
  bpm,
  locked,
  disabled,
  onCommit,
  onTap,
}: TempoControlProps): ReactElement {
  const [draft, setDraft] = useState(formatBpm(bpm));
  const [dragging, setDragging] = useState(false);
  const draftRef = useRef(draft);
  const focusedRef = useRef(false);
  const skipBlurRef = useRef(false);
  const dragRef = useRef<DragState | null>(null);
  const blocked = disabled || locked;

  useEffect(() => {
    if (focusedRef.current || dragRef.current !== null) return;

    const next = formatBpm(bpm);

    draftRef.current = next;
    setDraft(next);
  }, [bpm]);

  const setDraftValue = (value: string): void => {
    draftRef.current = value;
    setDraft(value);
  };

  const commitText = (text: string): void => {
    const parsed = parseBpm(text);

    if (parsed === null) {
      setDraftValue(formatBpm(bpm));
      return;
    }

    const formatted = formatBpm(parsed);

    setDraftValue(formatted);

    if (Math.abs(parsed - bpm) > 1.0e-9) void onCommit(parsed);
  };

  const commitStep = (delta: number): void => {
    if (blocked) return;

    const base = parseBpm(draftRef.current) ?? bpm;
    const next = clampBpm(base + delta);

    setDraftValue(formatBpm(next));
    void onCommit(next);
  };

  const onBlur = (): void => {
    focusedRef.current = false;

    if (skipBlurRef.current) {
      skipBlurRef.current = false;
      return;
    }

    commitText(draftRef.current);
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      skipBlurRef.current = true;
      setDraftValue(formatBpm(bpm));
      event.currentTarget.blur();
      return;
    }

    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      commitStep(
        event.key === "ArrowUp"
          ? event.shiftKey
            ? 5
            : 1
          : event.shiftKey
            ? -5
            : -1,
      );
    }
  };

  const onGripPointerDown = (event: PointerEvent<HTMLSpanElement>): void => {
    if (blocked || event.button !== 0) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    focusedRef.current = false;
    dragRef.current = { startY: event.clientY, startBpm: bpm, last: bpm };
    setDragging(true);
  };

  const onGripPointerMove = (event: PointerEvent<HTMLSpanElement>): void => {
    const drag = dragRef.current;

    if (drag === null) return;

    const delta = (drag.startY - event.clientY) * 0.5;
    const next = clampBpm(Math.round((drag.startBpm + delta) * 10) / 10);

    drag.last = next;
    setDraftValue(formatBpm(next));
  };

  const finishDrag = (event: PointerEvent<HTMLSpanElement>): void => {
    const drag = dragRef.current;

    if (drag === null) return;

    dragRef.current = null;
    setDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);

    if (Math.abs(drag.last - drag.startBpm) > 1.0e-9) void onCommit(drag.last);
    else setDraftValue(formatBpm(bpm));
  };

  const cancelDrag = (): void => {
    if (dragRef.current === null) return;

    dragRef.current = null;
    setDragging(false);
    setDraftValue(formatBpm(bpm));
  };

  return (
    <div
      className={`arrangement-tempo${locked ? " arrangement-tempo--locked" : ""}${dragging ? " arrangement-tempo--dragging" : ""}`}
      data-testid="arrangement-tempo"
      data-locked={locked ? "true" : "false"}
      title={locked ? TEMPO_LOCKED_MESSAGE : undefined}
    >
      <span
        className="arrangement-tempo__grip"
        data-testid="arrangement-bpm-drag"
        role="slider"
        aria-label="Drag to adjust tempo"
        aria-valuemin={MIN_BPM}
        aria-valuemax={MAX_BPM}
        aria-valuenow={bpm}
        aria-disabled={blocked ? "true" : "false"}
        tabIndex={blocked ? -1 : 0}
        title={locked ? TEMPO_LOCKED_MESSAGE : "Drag vertically to adjust BPM"}
        onPointerDown={onGripPointerDown}
        onPointerMove={onGripPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={cancelDrag}
        onLostPointerCapture={cancelDrag}
      >
        ↕
      </span>
      <button
        type="button"
        className="transport-button transport-button--small"
        data-testid="arrangement-bpm-down"
        aria-label="Decrease BPM"
        title="Decrease BPM"
        disabled={blocked}
        onClick={() => {
          commitStep(-1);
        }}
      >
        −
      </button>
      <input
        className="arrangement-tempo__input"
        data-testid="arrangement-bpm-input"
        type="text"
        inputMode="decimal"
        aria-label="Tempo in BPM"
        value={draft}
        disabled={blocked}
        title={locked ? TEMPO_LOCKED_MESSAGE : "Tempo in BPM"}
        onFocus={() => {
          focusedRef.current = true;
        }}
        onChange={(event) => {
          setDraftValue(event.currentTarget.value);
        }}
        onBlur={onBlur}
        onKeyDown={onInputKeyDown}
      />
      <button
        type="button"
        className="transport-button transport-button--small"
        data-testid="arrangement-bpm-up"
        aria-label="Increase BPM"
        title="Increase BPM"
        disabled={blocked}
        onClick={() => {
          commitStep(1);
        }}
      >
        +
      </button>
      <button
        type="button"
        className="transport-button transport-button--text"
        data-testid="arrangement-tap-tempo"
        title={
          locked
            ? TEMPO_LOCKED_MESSAGE
            : "Tap tempo — tap repeatedly at the tempo you want"
        }
        disabled={blocked}
        onClick={() => {
          void onTap();
        }}
      >
        Tap
      </button>
      <span className="arrangement-tempo__unit" aria-hidden="true">
        BPM
      </span>
      {locked ? (
        <span
          className="arrangement-tempo__lock"
          data-testid="arrangement-tempo-locked"
          role="status"
          title={TEMPO_LOCKED_MESSAGE}
        >
          Tempo locked · audio clips
        </span>
      ) : null}
    </div>
  );
}
