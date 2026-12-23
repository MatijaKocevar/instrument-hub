import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from "react";

import { subscribeFrame } from "../../../state/runtime/frame-loop";
import { useMeterStore } from "../hooks/use-meter-store";
import { approachMeterPercent } from "../utils/meter-animation";
import type { MeterSnapshot } from "../utils/meter-frame";
import { meterLevelForPeak } from "../utils/meter-level";

const PEAK_HOLD_MS = 1200;
const SILENCE_PEAK = 1.0e-6;
const ATTACK_MS = 8;
const RELEASE_MS = 18;
const HOLD_MS = 24;

export interface TrackLevelMeterProps {
  readonly slot: number;
  readonly index: number;
  readonly active: boolean;
  readonly source?: "slot" | "master";
}

function peakText(live: boolean, peak: number, db: number): string {
  if (!live || peak <= SILENCE_PEAK) return "−∞ dB";

  return `${db.toFixed(1)} dB`;
}

function peakForSnapshot(
  snapshot: MeterSnapshot,
  slot: number,
  source: "slot" | "master",
  active: boolean,
): { readonly live: boolean; readonly peak: number } {
  const live = active && snapshot.connected;

  if (!live) return { live, peak: 0 };

  const peak =
    source === "master"
      ? snapshot.masterPeak
      : (snapshot.slots[slot]?.peak ?? 0);

  return { live, peak };
}

export function TrackLevelMeter({
  slot,
  index,
  active,
  source = "slot",
}: TrackLevelMeterProps): ReactElement {
  const store = useMeterStore();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLSpanElement | null>(null);
  const coverRef = useRef<HTMLSpanElement | null>(null);
  const holdRef = useRef<HTMLSpanElement | null>(null);
  const peakRef = useRef<HTMLSpanElement | null>(null);
  const targetPeakRef = useRef(0);
  const displayPercentRef = useRef(0);
  const holdTargetRef = useRef(0);
  const displayHoldRef = useRef(0);
  const lastPeakAtRef = useRef(0);
  const clippedRef = useRef(false);
  const rearmRef = useRef(true);
  const [clipped, setClipped] = useState(false);

  useEffect(() => {
    const applyFrame = (now: number, deltaMs: number): void => {
      const snapshot = store.getSnapshot();
      const { live, peak } = peakForSnapshot(snapshot, slot, source, active);
      const targetPercent = live ? meterLevelForPeak(peak).percent : 0;

      targetPeakRef.current = peak;

      let holdTarget = live ? holdTargetRef.current : 0;

      if (!live) {
        holdTargetRef.current = 0;
        lastPeakAtRef.current = 0;
        rearmRef.current = true;

        if (clippedRef.current) {
          clippedRef.current = false;
          setClipped(false);
        }
      } else {
        if (peak < 1) rearmRef.current = true;
        else if (rearmRef.current && !clippedRef.current) {
          clippedRef.current = true;
          setClipped(true);
        }

        if (targetPercent >= holdTarget) {
          lastPeakAtRef.current = now;

          if (targetPercent > holdTarget) holdTarget = targetPercent;
        } else if (now - lastPeakAtRef.current >= PEAK_HOLD_MS) {
          holdTarget = targetPercent;
        }

        holdTargetRef.current = holdTarget;
      }

      const percent = approachMeterPercent(
        displayPercentRef.current,
        targetPercent,
        deltaMs,
        ATTACK_MS,
        RELEASE_MS,
      );

      displayPercentRef.current = percent;

      const hold = approachMeterPercent(
        displayHoldRef.current,
        live ? holdTarget : 0,
        deltaMs,
        HOLD_MS,
        HOLD_MS,
      );

      displayHoldRef.current = hold;

      const container = containerRef.current;

      if (container !== null) {
        const connected = live ? "true" : "false";

        if (container.dataset.connected !== connected)
          container.dataset.connected = connected;
      }

      const percentText = percent.toFixed(1);
      const fill = fillRef.current;

      if (fill !== null && fill.dataset.percent !== percentText)
        fill.dataset.percent = percentText;

      const cover = coverRef.current;

      if (cover !== null)
        cover.style.transform = `scaleY(${(1 - percent / 100).toFixed(4)})`;

      const holdLine = holdRef.current;

      if (holdLine !== null) {
        const holdText = hold.toFixed(1);
        const visible = live && hold > 0 ? "true" : "false";

        if (holdLine.dataset.percent !== holdText) {
          holdLine.dataset.percent = holdText;
          holdLine.style.bottom = `${holdText}%`;
        }

        if (holdLine.dataset.visible !== visible)
          holdLine.dataset.visible = visible;
      }

      const peakLabel = peakRef.current;

      if (peakLabel !== null) {
        const liveText = live ? "true" : "false";
        const db = -60 + percent * 0.6;
        const dbText = live && peak > SILENCE_PEAK ? db.toFixed(1) : "-inf";
        const labelText = peakText(live, peak, db);

        if (peakLabel.dataset.db !== dbText) peakLabel.dataset.db = dbText;
        if (peakLabel.dataset.live !== liveText)
          peakLabel.dataset.live = liveText;
        if (peakLabel.textContent !== labelText)
          peakLabel.textContent = labelText;
      }
    };

    const unsubscribeFrame = active ? subscribeFrame(applyFrame) : () => {};

    return () => {
      unsubscribeFrame();
    };
  }, [active, slot, source, store]);

  const snapshot = store.getSnapshot();
  const current = peakForSnapshot(snapshot, slot, source, active);
  const level = meterLevelForPeak(current.peak);
  const percent = level.percent.toFixed(1);
  const showClip = current.live && clipped;
  const prefix = source === "master" ? "master" : "track";
  const coverStyle = {
    transform: `scaleY(${(1 - level.percent / 100).toFixed(4)})`,
  } satisfies CSSProperties;

  return (
    <div
      ref={containerRef}
      className="absolute inset-[0] z-[3] pointer-events-none track-grid__meter-layer"
      data-testid={`${prefix}-meter`}
      data-source={source}
      data-slot={source === "master" ? -1 : slot}
      data-connected={current.live ? "true" : "false"}
    >
      <span
        className="absolute top-[42px] bottom-[18px] left-[38%] w-[5px] overflow-hidden [border:1px_solid_var(--ab-line)] rounded-[0] [background:var(--ab-deep)] [transform:translateX(-50%)] [.track-grid\_\_volume--inactive_&]:[border-color:var(--ab-line-soft)] [.track-grid\_\_volume--inactive_&]:[background:var(--ab-deep)] [.stage\_\_mixer_&]:top-[30px] [.stage\_\_mixer_&]:bottom-[14px] track-grid__fader-rail"
        data-testid={`${prefix}-fader-rail`}
        aria-hidden="true"
      >
        <span
          ref={fillRef}
          className="absolute inset-[0] [background:linear-gradient(_0deg,_#4f9e4f_0%,_#79bc79_72%,_#d6a63c_86%,_#d67f3c_96%,_#d96161_100%_)] track-grid__meter-fill"
          data-testid={`${prefix}-meter-fill`}
          data-percent={percent}
        />
        <span
          ref={coverRef}
          className="absolute inset-[0] [background:var(--ih-inset)] [transform-origin:top] [will-change:transform] track-grid__meter-cover"
          style={coverStyle}
          aria-hidden="true"
        />
        <span
          ref={holdRef}
          className="absolute right-[0] left-[0] h-[2px] [background:var(--ih-text-bright)] opacity-[0] [transform:translateY(50%)] [&[data-visible=true]]:opacity-[1] track-grid__meter-hold"
          data-testid={`${prefix}-meter-hold`}
          data-percent="0.0"
          data-visible="false"
          style={{ bottom: "0%" }}
        />
      </span>

      <span
        ref={peakRef}
        className="[.track-grid\_\_volume--inactive_&]:text-[var(--ab-dim)] absolute top-[18px] left-[4px] px-[2px] py-[1px] [border:1px_solid_var(--ab-line)] rounded-[0] [background:var(--ab-deep)] text-[var(--ab-muted)] [font-family:var(--ih-mono)] text-[9px] [font-variant-numeric:tabular-nums] leading-[1] [&[data-live=true]]:text-[var(--ab-text)] [.stage\_\_mixer_&]:hidden track-grid__fader-peak"
        data-testid={`${prefix}-fader-peak`}
        data-db="-inf"
        data-live={current.live ? "true" : "false"}
        aria-hidden="true"
      >
        {peakText(current.live, current.peak, level.db)}
      </span>

      {showClip ? (
        <button
          type="button"
          className="absolute top-[4px] left-[4px] z-[2] p-[1px_3px] [border:0] rounded-[0] [background:var(--ab-red)] text-[var(--ih-on-danger)] [font:inherit] [font-family:var(--ih-mono)] text-[9px] font-bold tracking-[0.04em] leading-[1] cursor-pointer pointer-events-auto [&:focus-visible]:[outline:1px_solid_var(--ab-text-bright)] [&:focus-visible]:outline-offset-[1px] track-grid__meter-clip"
          data-testid={`${prefix}-meter-clip`}
          data-help={
            source === "master"
              ? "Clear the master clip indicator."
              : `Clear the clip indicator on track ${String(index + 1)}.`
          }
          aria-label={
            source === "master"
              ? "Clear master clip"
              : `Clear track ${String(index + 1)} clip`
          }
          onClick={() => {
            if (!clippedRef.current) return;

            clippedRef.current = false;
            rearmRef.current = targetPeakRef.current < 1;
            setClipped(false);
          }}
        >
          CLIP
        </button>
      ) : null}
    </div>
  );
}
