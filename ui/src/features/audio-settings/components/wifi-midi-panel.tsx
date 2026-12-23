import type { ReactElement } from "react";

import type {
  ControlAudioState,
  ControlMidiInput,
  ControlMidiState,
} from "../../../api/client";
import { AbButton } from "../../../ui";
import { formatMs } from "../utils/model";

export interface WifiMidiPanelProps {
  readonly midi: ControlMidiState | null;
  readonly audio: ControlAudioState | null;
  readonly busy: boolean;
  readonly onMeasure: (id: string) => void;
}

interface WifiMidiRowProps {
  readonly input: ControlMidiInput;
  readonly desktopMs: number;
  readonly busy: boolean;
  readonly onMeasure: (id: string) => void;
}

function ageLabel(ageMs: number): string {
  if (ageMs < 3000) return "now";
  if (ageMs < 60000) return `${String(Math.round(ageMs / 1000))} s ago`;

  return "stale";
}

function WifiMidiRow({
  input,
  desktopMs,
  busy,
  onMeasure,
}: WifiMidiRowProps): ReactElement {
  const latency = input.networkLatency;
  const measurement = input.latencyMeasurement;
  const running = measurement?.state === "running";
  const done = measurement?.state === "done";
  const roundTrip = done ? measurement.roundTripMs : latency?.roundTripMs;
  const oneWay = done ? measurement.oneWayMs : latency?.oneWayMs;
  const browser = done ? measurement.browserMs : latency?.browserMs;
  const p95 = done ? measurement.p95Ms : latency?.p95Ms;
  const browserP95 = done ? measurement.browserP95Ms : latency?.browserP95Ms;
  const emptySession = done && measurement.samples === 0;
  const hasNumbers =
    roundTrip !== undefined && oneWay !== undefined && !emptySession;

  return (
    <div className="flex flex-col gap-[4px] [.audio-settings__wifi-row_+&]:mt-[6px] [.audio-settings__wifi-row_+&]:border-t [.audio-settings__wifi-row_+&]:border-[var(--ab-line)] [.audio-settings__wifi-row_+&]:pt-[6px] audio-settings__wifi-row">
      <div className="flex items-baseline justify-between gap-[8px] audio-settings__wifi-head">
        <strong className="text-[11px] font-bold text-[var(--ab-text-bright)] audio-settings__wifi-name">
          {input.name}
        </strong>
        <span className="whitespace-nowrap text-[9px] text-[var(--ab-muted)] [font-family:var(--ih-mono)] audio-settings__wifi-state">
          {input.port} · {input.open ? "connected" : "disabled"}
        </span>
      </div>

      {hasNumbers ? (
        <>
          <dl className="m-0 grid grid-cols-[repeat(4,_minmax(0,_1fr))] gap-[6px] [&_div]:flex [&_div]:min-w-0 [&_div]:flex-col [&_div]:gap-[1px] [&_dt]:text-[9px] [&_dt]:font-bold [&_dt]:uppercase [&_dt]:tracking-[0.06em] [&_dt]:text-[var(--ab-muted)] [&_dd]:m-0 [&_dd]:text-[12px] [&_dd]:text-[var(--ab-text-bright)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:[font-variant-numeric:tabular-nums] max-[720px]:grid-cols-[repeat(2,_minmax(0,_1fr))] audio-settings__latency">
            <div>
              <dt>Round trip</dt>
              <dd data-testid="wifi-midi-round-trip">
                {formatMs(roundTrip)} ms
              </dd>
            </div>
            <div>
              <dt>One-way</dt>
              <dd data-testid="wifi-midi-one-way">{formatMs(oneWay)} ms</dd>
            </div>
            <div className="[&_dd]:text-[var(--ab-orange-bright)] audio-settings__latency-total">
              <dt>To sound</dt>
              <dd data-testid="wifi-midi-total">
                {formatMs(oneWay + (browser ?? 0) + desktopMs)} ms
              </dd>
            </div>
            <div>
              <dt>{done ? "Samples" : "Updated"}</dt>
              <dd data-testid="wifi-midi-age">
                {done
                  ? String(measurement.samples)
                  : ageLabel(latency?.ageMs ?? 0)}
              </dd>
            </div>
          </dl>

          {running ? (
            <p className="m-0 text-[9px] leading-[1.4] text-[var(--ab-muted)] audio-settings__section-note">
              Measuring: {String(Math.ceil(measurement.remainingMs / 1000))} s
              left · {String(measurement.samples)} samples. Play normally.
            </p>
          ) : (
            <p className="m-0 text-[9px] leading-[1.4] text-[var(--ab-muted)] audio-settings__section-note">
              p95 {formatMs(p95 ?? 0)} ms round trip,{" "}
              {formatMs((p95 ?? 0) / 2 + (browserP95 ?? 0) + desktopMs)} ms to
              sound.
              {done
                ? ` Max ${formatMs(measurement.maxMs)} ms over ${String(measurement.samples)} samples.`
                : " Includes the desktop audio path and the phone's handler delay; excludes the keyboard's USB hop."}
            </p>
          )}
        </>
      ) : emptySession ? (
        <p className="m-0 text-[9px] leading-[1.4] text-[var(--ab-muted)] audio-settings__section-note">
          No samples arrived. Reload the phone page, turn WiFi MIDI back on,
          then measure again.
        </p>
      ) : (
        <p className="m-0 text-[9px] leading-[1.4] text-[var(--ab-muted)] audio-settings__section-note">
          Waiting for the phone&apos;s first report. Play a note on the stage.
        </p>
      )}

      <AbButton
        variant="active"
        className="self-start font-bold disabled:cursor-default audio-settings__wifi-measure"
        help="Measure WiFi MIDI round-trip latency for 30 seconds while playing notes on the phone."
        data-testid="wifi-midi-measure"
        disabled={!input.open || busy || running}
        onClick={() => {
          onMeasure(input.id);
        }}
      >
        {running ? "Measuring…" : done ? "Measure again" : "Measure 30 s"}
      </AbButton>
    </div>
  );
}

export function WifiMidiPanel({
  midi,
  audio,
  busy,
  onMeasure,
}: WifiMidiPanelProps): ReactElement | null {
  if (audio === null) return null;

  const inputs = (midi?.inputs ?? []).filter((input) => input.port === "WiFi");
  const desktopMs = audio.latency.bufferMs / 2 + audio.latency.totalMs;

  return (
    <section
      className="flex min-w-0 flex-col border border-[var(--ab-line)] bg-[var(--ab-row)] audio-settings__panel audio-settings__wifi"
      data-testid="wifi-midi-latency"
    >
      <h3 className="m-0 flex h-[22px] flex-none items-center border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[6px] text-[9px] font-bold uppercase leading-none tracking-[0.08em] text-[var(--ab-muted)]">
        WiFi MIDI
      </h3>
      <div className="flex flex-col p-[8px]">
        {inputs.length === 0 ? (
          <p className="m-0 text-[10px] leading-[1.4] text-[var(--ab-muted)] audio-settings__section-note">
            No phone connected. Turn on WiFi MIDI on the phone to see its
            latency here.
          </p>
        ) : (
          inputs.map((input) => (
            <WifiMidiRow
              key={input.id}
              input={input}
              desktopMs={desktopMs}
              busy={busy}
              onMeasure={onMeasure}
            />
          ))
        )}
      </div>
    </section>
  );
}
