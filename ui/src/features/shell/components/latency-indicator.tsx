import type { ReactElement } from "react";

import type { ControlAudioState, ControlMidiState } from "../../../api/client";

export interface LatencyIndicatorProps {
  readonly audio: ControlAudioState | null;
  readonly midi: ControlMidiState | null;
}

function ms(value: number): string {
  return `${value.toFixed(2)}ms`;
}

export function LatencyIndicator({
  audio,
  midi,
}: LatencyIndicatorProps): ReactElement | null {
  if (audio === null) return null;

  const phone = (midi?.inputs ?? []).find(
    (input) =>
      input.port === "WiFi" && input.open && input.networkLatency !== undefined,
  );
  const latency = phone?.networkLatency;
  const wifiMs =
    latency === undefined ? null : latency.oneWayMs + latency.browserMs;
  const desktopMs = audio.latency.bufferMs / 2 + audio.latency.totalMs;
  const totalMs = desktopMs + (wifiMs ?? 0);
  const title =
    latency === undefined
      ? `Audio buffer and device latency ${ms(desktopMs)}`
      : `WiFi p95 ${ms(latency.p95Ms)} · round trip ${ms(latency.roundTripMs)} · audio ${ms(desktopMs)}`;

  return (
    <span
      className="flex-none whitespace-nowrap px-[4px] text-[10px] leading-none text-[var(--ab-muted)] [font-variant-numeric:tabular-nums] [&_strong]:font-bold [&_strong]:text-[var(--ab-text-bright)] latency-indicator"
      data-testid="grid-latency"
      data-wifi-ms={wifiMs === null ? "" : wifiMs.toFixed(2)}
      data-total-ms={totalMs.toFixed(2)}
      title={title}
      data-help={`${title}. Latency is measured from the audio buffer, device and any connected WiFi MIDI bridge.`}
    >
      {wifiMs !== null ? (
        <>
          <span>
            WiFi: <strong>{ms(wifiMs)}</strong>
          </span>
          <span className="m-[0_4px] latency-indicator__separator">/</span>
        </>
      ) : null}
      <span>
        Total: <strong>{ms(totalMs)}</strong>
      </span>
    </span>
  );
}
