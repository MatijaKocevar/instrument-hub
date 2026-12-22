import type {
  ControlState,
  ControlTransport,
  ControlTransportPatch,
} from "../../api/client";
import { ctx } from "../runtime/action-context";
import { failureToast } from "../utils/errors";
import { armSlot } from "./patch-arm";

const TICKS_PER_QUARTER = 960;

function wrapTickIntoLoop(
  tick: number,
  loop: ControlTransport["loop"],
): number {
  if (!loop.enabled || loop.endTick <= loop.startTick) return tick;
  if (tick < loop.endTick) return tick;

  const length = loop.endTick - loop.startTick;
  const offset = (((tick - loop.startTick) % length) + length) % length;

  return loop.startTick + offset;
}

function mergeTransport(
  previous: ControlTransport,
  patch: ControlTransportPatch,
): ControlTransport {
  const { loop, timeSignature, tapTempo, ...scalars } = patch;
  const next = { ...previous, ...scalars } as ControlTransport;

  if (loop !== undefined) next.loop = { ...previous.loop, ...loop };
  if (timeSignature !== undefined)
    next.timeSignature = { ...previous.timeSignature, ...timeSignature };

  if (patch.ppq !== undefined) {
    const ppq = Math.max(0, patch.ppq);
    const tick = Math.round(ppq * TICKS_PER_QUARTER);

    next.ppq = ppq;
    next.positionTicks = wrapTickIntoLoop(tick, next.loop);
  } else if (loop !== undefined) {
    next.positionTicks = wrapTickIntoLoop(previous.positionTicks, next.loop);
  }

  return next;
}

let _transportSequence = 0;

let _transportInFlight = 0;

export async function updateTransport(
  patch: ControlTransportPatch,
  report = true,
): Promise<boolean> {
  const previous = ctx().getSnapshot().state;
  const sequence = _transportSequence + 1;
  _transportSequence = sequence;
  _transportInFlight += 1;

  if (previous !== null) {
    ctx().patch({
      state: {
        ...previous,
        transport: mergeTransport(previous.transport, patch),
      },
    });
  }

  try {
    const transport = await ctx().api.controlTransport(patch);

    const current = ctx().getSnapshot().state;

    if (sequence === _transportSequence && current !== null) {
      ctx().patch({
        state: { ...current, transport },
      });
    }

    return true;
  } catch (error) {
    if (sequence === _transportSequence) {
      ctx().patch({
        ...(previous === null ? {} : { state: previous }),
      });
    }

    if (report)
      ctx().notify(
        failureToast("Could not change transport", error, "transport"),
      );

    return false;
  } finally {
    _transportInFlight -= 1;
  }
}

export async function panic(): Promise<boolean> {
  const disarmed = await armSlot(null, false);
  const stopped = await updateTransport(
    {
      playing: false,
      ppq: 0,
      positionSamples: 0,
    },
    false,
  );

  if (!disarmed || !stopped) {
    ctx().notify({
      ...failureToast(
        "Panic failed",
        "The engine did not acknowledge the stop command.",
        "panic",
      ),
      sticky: true,
    });
    return false;
  }

  ctx().notify({
    severity: "success",
    title: "All sound stopped",
    key: "panic",
  });

  return true;
}

export function preservePendingTransport(state: ControlState): ControlState {
  const current = ctx().getSnapshot().state;

  return _transportInFlight > 0 && current !== null
    ? { ...state, transport: current.transport }
    : state;
}
