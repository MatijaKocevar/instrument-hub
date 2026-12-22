import {
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from "react";

import { meterLevelForPeak } from "../utils/meter-level";
import { TrackMetersContext } from "../utils/track-meters-context";

const PEAK_HOLD_MS = 1200;
const SILENCE_PEAK = 1.0e-6;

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

export function TrackLevelMeter({
  slot,
  index,
  active,
  source = "slot",
}: TrackLevelMeterProps): ReactElement {
  const meters = useContext(TrackMetersContext);
  const live = active && meters.connected;
  const peak =
    live && source === "master"
      ? meters.masterPeak
      : live
        ? (meters.slots[slot]?.peak ?? 0)
        : 0;
  const level = meterLevelForPeak(peak);
  const prefix = source === "master" ? "master" : "track";
  const [hold, setHold] = useState(0);
  const lastPeakAt = useRef(0);
  const [clipped, setClipped] = useState(false);

  useEffect(() => {
    if (!live) {
      if (hold !== 0) setHold(0);
      lastPeakAt.current = 0;
      return;
    }

    const now = Date.now();

    if (level.percent >= hold) {
      lastPeakAt.current = now;

      if (level.percent > hold) setHold(level.percent);

      return;
    }

    if (now - lastPeakAt.current >= PEAK_HOLD_MS && level.percent !== hold)
      setHold(level.percent);
  });

  useEffect(() => {
    if (!live || peak < 1) return;

    setClipped(true);
  }, [live, peak]);

  useEffect(() => {
    if (!live) setClipped(false);
  }, [live]);

  const percent = level.percent.toFixed(1);
  const showClip = live && clipped;
  const fillStyle = {
    clipPath: `inset(${(100 - level.percent).toFixed(1)}% 0 0 0)`,
  } satisfies CSSProperties;
  const holdStyle = {
    bottom: `${hold.toFixed(1)}%`,
  } satisfies CSSProperties;

  return (
    <div
      className="absolute inset-[0] z-[3] pointer-events-none track-grid__meter-layer"
      data-testid={`${prefix}-meter`}
      data-source={source}
      data-slot={source === "master" ? -1 : slot}
      data-connected={live ? "true" : "false"}
    >
      <span
        className="absolute top-[42px] bottom-[18px] left-[38%] w-[6px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] [transform:translateX(-50%)] [.track-grid\_\_volume--inactive_&]:[border-color:var(--ih-border)] [.track-grid\_\_volume--inactive_&]:[background:var(--ih-inset)] [.stage\_\_mixer_&]:top-[30px] [.stage\_\_mixer_&]:bottom-[14px] track-grid__fader-rail"
        data-testid={`${prefix}-fader-rail`}
        aria-hidden="true"
      >
        <span
          className="absolute inset-[0] [background:linear-gradient(_0deg,_#4f9e4f_0%,_#79bc79_72%,_#d6a63c_86%,_#d67f3c_96%,_#d96161_100%_)] [transition:clip-path_40ms_linear] motion-reduce:[transition:none] track-grid__meter-fill"
          data-testid={`${prefix}-meter-fill`}
          data-percent={percent}
          style={fillStyle}
        />
        <span
          className="absolute right-[0] left-[0] h-[2px] [background:var(--ih-text-bright)] opacity-[0] [transform:translateY(50%)] [transition:bottom_40ms_linear,_opacity_80ms_linear] [&[data-visible=true]]:opacity-[1] motion-reduce:[transition:none] track-grid__meter-hold"
          data-testid={`${prefix}-meter-hold`}
          data-percent={hold.toFixed(1)}
          data-visible={live && hold > 0 ? "true" : "false"}
          style={holdStyle}
        />
      </span>

      <span
        className="[.track-grid\_\_volume--inactive_&]:[background:transparent] [.track-grid\_\_volume--inactive_&]:text-[var(--ih-dim)] absolute top-[18px] left-[4px] p-[1px_3px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[10px] [font-variant-numeric:tabular-nums] leading-[1] [&[data-live=true]]:text-[var(--ih-text)] [.stage\_\_mixer_&]:hidden track-grid__fader-peak"
        data-testid={`${prefix}-fader-peak`}
        data-db={live && peak > SILENCE_PEAK ? level.db.toFixed(1) : "-inf"}
        data-live={live ? "true" : "false"}
        aria-hidden="true"
      >
        {peakText(live, peak, level.db)}
      </span>

      {showClip ? (
        <button
          type="button"
          className="absolute top-[4px] left-[4px] z-[2] p-[1px_3px] [border:0] rounded-[var(--ih-radius-sm)] [background:var(--ih-danger)] text-[#fff] [font:inherit] [font-family:var(--ih-mono)] text-[10px] font-bold tracking-[0.04em] leading-[1] cursor-pointer pointer-events-auto [&:focus-visible]:[outline:2px_solid_var(--ih-text-bright)] [&:focus-visible]:outline-offset-[1px] track-grid__meter-clip"
          data-testid={`${prefix}-meter-clip`}
          aria-label={
            source === "master"
              ? "Clear master clip"
              : `Clear track ${String(index + 1)} clip`
          }
          onClick={() => {
            setClipped(false);
          }}
        >
          CLIP
        </button>
      ) : null}
    </div>
  );
}
