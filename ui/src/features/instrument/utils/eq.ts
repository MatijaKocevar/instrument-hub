export type EqBandKey = "low" | "mid" | "high";

export type EqBandType = "lowShelf" | "peak" | "highShelf";

export interface EqBand {
  readonly key: EqBandKey;
  readonly label: string;
  readonly type: EqBandType;
  readonly frequencyHz: number;
  readonly gainDb: number;
  readonly q: number;
  readonly enabled: boolean;
}

export interface EqBandEdit {
  readonly frequencyHz?: number;
  readonly gainDb?: number;
  readonly q?: number;
  readonly enabled?: boolean;
}

interface EqBandDefinition {
  readonly key: EqBandKey;
  readonly label: string;
  readonly type: EqBandType;
  readonly defaultFrequencyHz: number;
  readonly defaultQ: number;
}

export const EQ_BAND_DEFINITIONS: readonly EqBandDefinition[] = [
  {
    key: "low",
    label: "Low",
    type: "lowShelf",
    defaultFrequencyHz: 100,
    defaultQ: 0.7071068,
  },
  {
    key: "mid",
    label: "Mid",
    type: "peak",
    defaultFrequencyHz: 1000,
    defaultQ: 1,
  },
  {
    key: "high",
    label: "High",
    type: "highShelf",
    defaultFrequencyHz: 10000,
    defaultQ: 0.7071068,
  },
];

export const EQ_MIN_FREQUENCY_HZ = 20;
export const EQ_MAX_FREQUENCY_HZ = 20000;
export const EQ_MIN_GAIN_DB = -24;
export const EQ_MAX_GAIN_DB = 24;
export const EQ_MIN_Q = 0.1;
export const EQ_MAX_Q = 18;
export const EQ_DEFAULT_SAMPLE_RATE = 48000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clampParameter(
  value: number | undefined,
  min: number,
  max: number,
  fallback: number,
): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;

  return clamp(value, min, max);
}

export function readEqBands(
  parameters: Readonly<Record<string, number>>,
): readonly EqBand[] {
  return EQ_BAND_DEFINITIONS.map((definition) => ({
    key: definition.key,
    label: definition.label,
    type: definition.type,
    frequencyHz: clampParameter(
      parameters[`${definition.key}FrequencyHz`],
      EQ_MIN_FREQUENCY_HZ,
      EQ_MAX_FREQUENCY_HZ,
      definition.defaultFrequencyHz,
    ),
    gainDb: clampParameter(
      parameters[`${definition.key}GainDb`],
      EQ_MIN_GAIN_DB,
      EQ_MAX_GAIN_DB,
      0,
    ),
    q: clampParameter(
      parameters[`${definition.key}Q`],
      EQ_MIN_Q,
      EQ_MAX_Q,
      definition.defaultQ,
    ),
    enabled: (parameters[`${definition.key}Enabled`] ?? 1) >= 0.5,
  }));
}

export function eqBandParameters(
  key: EqBandKey,
  edit: EqBandEdit,
): Record<string, number> {
  const parameters: Record<string, number> = {};

  if (edit.frequencyHz !== undefined)
    parameters[`${key}FrequencyHz`] = edit.frequencyHz;
  if (edit.gainDb !== undefined) parameters[`${key}GainDb`] = edit.gainDb;
  if (edit.q !== undefined) parameters[`${key}Q`] = edit.q;
  if (edit.enabled !== undefined)
    parameters[`${key}Enabled`] = edit.enabled ? 1 : 0;

  return parameters;
}

interface BiquadCoefficients {
  readonly b0: number;
  readonly b1: number;
  readonly b2: number;
  readonly a1: number;
  readonly a2: number;
}

const identityCoefficients: BiquadCoefficients = {
  b0: 1,
  b1: 0,
  b2: 0,
  a1: 0,
  a2: 0,
};

function designBand(band: EqBand, sampleRate: number): BiquadCoefficients {
  if (!band.enabled || Math.abs(band.gainDb) < 1.0e-6)
    return identityCoefficients;

  const frequency = clamp(band.frequencyHz, 2, sampleRate * 0.49);
  const q = clamp(band.q, EQ_MIN_Q, EQ_MAX_Q);
  const a = Math.sqrt(10 ** (band.gainDb / 20));
  const omega = (2 * Math.PI * frequency) / sampleRate;
  const cosine = Math.cos(omega);
  const sine = Math.sin(omega);
  const plusOne = a + 1;
  const minusOne = a - 1;

  let raw: readonly [number, number, number, number, number, number];

  if (band.type === "lowShelf" || band.type === "highShelf") {
    const beta = (sine * Math.sqrt(a)) / q;
    const shelfCosine = minusOne * cosine;

    raw =
      band.type === "lowShelf"
        ? [
            a * (plusOne - shelfCosine + beta),
            a * 2 * (minusOne - plusOne * cosine),
            a * (plusOne - shelfCosine - beta),
            plusOne + shelfCosine + beta,
            -2 * (minusOne + plusOne * cosine),
            plusOne + shelfCosine - beta,
          ]
        : [
            a * (plusOne + shelfCosine + beta),
            a * -2 * (minusOne + plusOne * cosine),
            a * (plusOne + shelfCosine - beta),
            plusOne - shelfCosine + beta,
            2 * (minusOne - plusOne * cosine),
            plusOne - shelfCosine - beta,
          ];
  } else {
    const alpha = sine / (q * 2);
    const alphaA = alpha * a;
    const alphaOverA = alpha / a;

    raw = [
      1 + alphaA,
      -2 * cosine,
      1 - alphaA,
      1 + alphaOverA,
      -2 * cosine,
      1 - alphaOverA,
    ];
  }

  const a0 = raw[3];

  if (Math.abs(a0) < 1.0e-12) return identityCoefficients;

  return {
    b0: raw[0] / a0,
    b1: raw[1] / a0,
    b2: raw[2] / a0,
    a1: raw[4] / a0,
    a2: raw[5] / a0,
  };
}

export function eqResponseDb(
  bands: readonly EqBand[],
  frequencyHz: number,
  sampleRate = EQ_DEFAULT_SAMPLE_RATE,
): number {
  if (frequencyHz <= 0 || frequencyHz >= sampleRate * 0.5) return -300;

  const omega = (2 * Math.PI * frequencyHz) / sampleRate;
  const z1Re = Math.cos(omega);
  const z1Im = -Math.sin(omega);
  const z2Re = Math.cos(2 * omega);
  const z2Im = -Math.sin(2 * omega);
  let magnitude = 1;

  for (const band of bands) {
    const coefficients = designBand(band, sampleRate);

    if (coefficients === identityCoefficients) continue;

    const numeratorRe =
      coefficients.b0 + coefficients.b1 * z1Re + coefficients.b2 * z2Re;
    const numeratorIm = coefficients.b1 * z1Im + coefficients.b2 * z2Im;
    const denominatorRe = 1 + coefficients.a1 * z1Re + coefficients.a2 * z2Re;
    const denominatorIm = coefficients.a1 * z1Im + coefficients.a2 * z2Im;
    const denominatorMagnitude = Math.hypot(denominatorRe, denominatorIm);

    if (denominatorMagnitude > 0)
      magnitude *= Math.hypot(numeratorRe, numeratorIm) / denominatorMagnitude;
  }

  return magnitude > 0 ? 20 * Math.log10(Math.max(magnitude, 1.0e-6)) : -300;
}
