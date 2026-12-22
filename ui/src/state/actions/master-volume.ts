import type { ControlSettings, ControlState } from "../../api/client";
import { clampPan, clampTrackVolumeGain } from "../../features/grid";
import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";

type MasterSettingKey =
  "masterGain" | "masterBalance" | "masterLimiterThresholdDb";

const masterLimiterMinThresholdDb = -24;
const masterLimiterMaxThresholdDb = 0;

function withMasterSetting(
  state: ControlState,
  key: MasterSettingKey,
  value: number,
): ControlState {
  return {
    ...state,
    settings: { ...state.settings, [key]: value },
  };
}

let _sequence = 0;

let _inFlight = 0;

export function setMasterGain(gain: number): Promise<boolean> {
  if (!Number.isFinite(gain)) return Promise.resolve(false);

  const clamped = clampTrackVolumeGain(gain);

  return applySetting(
    "Could not set master volume",
    "masterGain",
    clamped,
    () => ctx().api.setMasterGain(clamped),
  );
}

export function setMasterBalance(balance: number): Promise<boolean> {
  if (!Number.isFinite(balance)) return Promise.resolve(false);

  const clamped = clampPan(balance);

  return applySetting(
    "Could not set master balance",
    "masterBalance",
    clamped,
    () => ctx().api.setMasterBalance(clamped),
  );
}

export function setMasterLimiterThreshold(
  thresholdDb: number,
): Promise<boolean> {
  if (!Number.isFinite(thresholdDb)) return Promise.resolve(false);

  const optimistic =
    thresholdDb >= masterLimiterMinThresholdDb &&
    thresholdDb <= masterLimiterMaxThresholdDb;

  return applySetting(
    "Could not set master limiter threshold",
    "masterLimiterThresholdDb",
    thresholdDb,
    () => ctx().api.setMasterLimiterThreshold(thresholdDb),
    optimistic,
  );
}

export function preservePendingMasterVolume(state: ControlState): ControlState {
  const current = ctx().getSnapshot().state;

  if (_inFlight === 0 || current === null) return state;

  return {
    ...state,
    settings: {
      ...state.settings,
      masterGain: current.settings.masterGain,
      masterBalance: current.settings.masterBalance,
      masterLimiterThresholdDb: current.settings.masterLimiterThresholdDb,
    },
  };
}

async function applySetting(
  title: string,
  key: MasterSettingKey,
  value: number,
  request: () => Promise<ControlSettings>,
  optimistic = true,
): Promise<boolean> {
  const previous = ctx().getSnapshot().state;

  if (previous === null) return false;

  const sequence = _sequence + 1;
  _sequence = sequence;
  _inFlight += 1;

  if (optimistic)
    ctx().patch({ state: withMasterSetting(previous, key, value) });

  try {
    const settings = await request();

    if (sequence === _sequence) {
      const current = ctx().getSnapshot().state;

      if (current !== null)
        ctx().patch({
          state: { ...current, settings },
          updatedAt: ctx().now(),
        });
    }

    return true;
  } catch (error) {
    if (sequence === _sequence) ctx().patch({ state: previous });

    ctx().notify(failureToast(title, error, `master:${key}`));
    return false;
  } finally {
    _inFlight -= 1;
  }
}
