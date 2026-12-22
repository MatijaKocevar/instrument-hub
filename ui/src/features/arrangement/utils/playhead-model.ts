import type { ControlTransport } from "../../../api/client";
import type { MeterTransportReading } from "../../grid";
import { PPQ_TICKS_PER_QUARTER } from "./timeline-model";

export interface PlayheadAnchor {
  readonly tick: number;
  readonly time: number;
  readonly bpm: number;
  readonly ppq: number;
  readonly playing: boolean;
  readonly loopEnabled: boolean;
  readonly loopStartTick: number;
  readonly loopEndTick: number;
}

export interface LiveTransportSnapshot {
  readonly connected: boolean;
  readonly transport?: MeterTransportReading | null;
}

export function nowMs(): number {
  return typeof performance === "undefined" ? Date.now() : performance.now();
}

export function anchorFor(
  transport: ControlTransport | null,
  ppq: number,
  time = nowMs(),
): PlayheadAnchor {
  return {
    tick: transport?.positionTicks ?? 0,
    time,
    bpm: transport?.bpm ?? 120,
    ppq,
    playing: transport?.playing === true,
    loopEnabled: transport?.loop.enabled === true,
    loopStartTick: transport?.loop.startTick ?? 0,
    loopEndTick: transport?.loop.endTick ?? 0,
  };
}

export function anchorForLive(
  transport: MeterTransportReading,
  ppq: number,
): PlayheadAnchor {
  return {
    tick: transport.positionTicks,
    time: transport.anchorTimeMs,
    bpm: transport.bpm,
    ppq,
    playing: transport.playing === true,
    loopEnabled: transport.loopEnabled === true,
    loopStartTick: transport.loopStartTick,
    loopEndTick: transport.loopEndTick,
  };
}

export function resolveLiveTransport(
  snapshot: LiveTransportSnapshot,
): MeterTransportReading | null {
  return snapshot.connected && snapshot.transport != null
    ? snapshot.transport
    : null;
}

export function resolvePlayheadAnchor(
  transport: ControlTransport | null,
  live: MeterTransportReading | null,
  ppq: number,
  now = nowMs(),
): PlayheadAnchor {
  return live !== null
    ? anchorForLive(live, ppq)
    : anchorFor(transport, ppq, now);
}

export function interpolateTick(
  anchor: PlayheadAnchor,
  time: number,
  fallbackPpq = PPQ_TICKS_PER_QUARTER,
): number {
  if (!anchor.playing) return anchor.tick;

  const elapsedSeconds = Math.max(0, (time - anchor.time) / 1000);
  const ticksPerSecond = (anchor.bpm / 60) * (anchor.ppq || fallbackPpq);
  let next = anchor.tick + elapsedSeconds * ticksPerSecond;

  if (
    anchor.loopEnabled &&
    anchor.loopEndTick > anchor.loopStartTick &&
    next >= anchor.loopEndTick
  ) {
    const length = anchor.loopEndTick - anchor.loopStartTick;
    const offset = (((next - anchor.loopStartTick) % length) + length) % length;

    next = anchor.loopStartTick + offset;
  }

  return next;
}
