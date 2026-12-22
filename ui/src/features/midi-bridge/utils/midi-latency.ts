export interface LatencyReport {
  readonly rttMs: number;
  readonly p95Ms: number;
  readonly browserMs: number;
  readonly browserP95Ms: number;
  readonly samples: number;
  readonly rtt: number[];
  readonly browser: number[];
}

export interface MidiProbeSink {
  recordEvent(startedAt: number, eventTimeStamp: number): void;
  recordRtt(rttMs: number): void;
  report(): LatencyReport | null;
}

interface Summary {
  readonly p50: number;
  readonly p95: number;
}

const CAPACITY = 256;

function add(samples: number[], value: number): void {
  if (!Number.isFinite(value) || value < 0) return;

  samples.push(value);

  if (samples.length > CAPACITY) samples.shift();
}

function summarize(samples: readonly number[]): Summary | null {
  if (samples.length === 0) return null;

  const sorted = [...samples].sort((left, right) => left - right);
  const at = (quantile: number): number =>
    sorted[
      Math.min(sorted.length - 1, Math.round(quantile * (sorted.length - 1)))
    ] ?? 0;

  return { p50: at(0.5), p95: at(0.95) };
}

export class MidiLatency implements MidiProbeSink {
  private browserSamples: number[] = [];
  private rttSamples: number[] = [];
  private pendingRtt: number[] = [];
  private pendingBrowser: number[] = [];
  private sampleCount = 0;

  recordEvent(startedAt: number, eventTimeStamp: number): void {
    const queued = startedAt - eventTimeStamp;

    if (queued < 0 || queued >= 2000) return;

    add(this.browserSamples, queued);
    add(this.pendingBrowser, queued);
  }

  recordRtt(rttMs: number): void {
    if (!Number.isFinite(rttMs) || rttMs < 0) return;

    add(this.rttSamples, rttMs);
    add(this.pendingRtt, rttMs);
    this.sampleCount += 1;
  }

  report(): LatencyReport | null {
    if (this.pendingRtt.length === 0 && this.pendingBrowser.length === 0)
      return null;

    const rtt = summarize(this.rttSamples);
    const browser = summarize(this.browserSamples);
    const report: LatencyReport = {
      rttMs: rtt?.p50 ?? 0,
      p95Ms: rtt?.p95 ?? 0,
      browserMs: browser?.p50 ?? 0,
      browserP95Ms: browser?.p95 ?? 0,
      samples: this.sampleCount,
      rtt: this.pendingRtt,
      browser: this.pendingBrowser,
    };

    this.pendingRtt = [];
    this.pendingBrowser = [];

    return report;
  }
}
