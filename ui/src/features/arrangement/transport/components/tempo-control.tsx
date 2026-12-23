import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactElement } from "react";

import {
  MAX_BPM,
  MIN_BPM,
  TEMPO_LOCKED_MESSAGE,
  clampBpm,
  formatBpm,
  parseBpm,
} from "../utils/transport-model";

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

const STEP_BUTTON =
  "inline-flex h-[20px] w-[16px] items-center justify-center border border-transparent bg-transparent p-0 text-[11px] leading-none text-[var(--ab-text)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] disabled:cursor-default disabled:opacity-35 transport-button transport-button--small";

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
      className={`inline-flex h-[22px] items-center gap-[1px] min-w-[0] border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[1px] arrangement-tempo${locked ? " border-[var(--ab-yellow)] arrangement-tempo--locked" : ""}${dragging ? " border-[var(--ab-orange)] arrangement-tempo--dragging" : ""}`}
      data-testid="arrangement-tempo"
      data-locked={locked ? "true" : "false"}
      title={locked ? TEMPO_LOCKED_MESSAGE : undefined}
    >
      <span
        className="inline-grid [place-items:center] w-[10px] h-[20px] text-[var(--ab-dim)] text-[11px] cursor-ns-resize [touch-action:none] select-none [&:hover]:text-[var(--ab-text-bright)] [&[aria-disabled=true]]:opacity-[0.35] [&[aria-disabled=true]]:cursor-default arrangement-tempo__grip"
        data-testid="arrangement-bpm-drag"
        role="slider"
        aria-label="Drag to adjust tempo"
        aria-valuemin={MIN_BPM}
        aria-valuemax={MAX_BPM}
        aria-valuenow={bpm}
        aria-disabled={blocked ? "true" : "false"}
        tabIndex={blocked ? -1 : 0}
        title={locked ? TEMPO_LOCKED_MESSAGE : "Drag vertically to adjust BPM"}
        data-help="Drag vertically to change the project tempo."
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
        className={STEP_BUTTON}
        data-testid="arrangement-bpm-down"
        aria-label="Decrease BPM"
        title="Decrease BPM"
        data-help="Lower the project tempo by one BPM."
        disabled={blocked}
        onClick={() => {
          commitStep(-1);
        }}
      >
        −
      </button>
      <input
        className="w-[42px] h-[20px] m-[0] border-0 bg-transparent p-[0_2px] text-[var(--ab-text-bright)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] text-right outline-none [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:disabled]:opacity-[0.55] arrangement-tempo__input"
        data-testid="arrangement-bpm-input"
        type="text"
        inputMode="decimal"
        aria-label="Tempo in BPM"
        data-help="Type a tempo in BPM and press Enter to apply it."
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
        className={STEP_BUTTON}
        data-testid="arrangement-bpm-up"
        aria-label="Increase BPM"
        title="Increase BPM"
        data-help="Raise the project tempo by one BPM."
        disabled={blocked}
        onClick={() => {
          commitStep(1);
        }}
      >
        +
      </button>
      <button
        type="button"
        className="inline-flex h-[20px] items-center justify-center border-0 border-l border-l-[var(--ab-line)] bg-transparent px-[5px] text-[9px] font-medium leading-none text-[var(--ab-text)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] disabled:cursor-default disabled:opacity-35 transport-button transport-button--text"
        data-testid="arrangement-tap-tempo"
        data-help="Tap repeatedly at the tempo you want to set it."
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
    </div>
  );
}
