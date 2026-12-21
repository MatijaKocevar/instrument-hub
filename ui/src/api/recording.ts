import type { Client } from "openapi-fetch";

import type { RequestGuard } from "./client";
import type { paths } from "./schema";
import type { ControlAudioAsset, ControlWaveformPeak } from "./types";

export interface RecordingEndpoints {
  getRecordingAsset(
    assetId: string,
    options?: { signal?: AbortSignal },
  ): Promise<ControlAudioAsset>;
}

function isPeak(value: unknown): value is ControlWaveformPeak {
  if (value === null || typeof value !== "object") return false;

  const peak = value as Partial<ControlWaveformPeak>;

  return typeof peak.min === "number" && typeof peak.max === "number";
}

function isAsset(value: unknown): value is ControlAudioAsset {
  if (value === null || typeof value !== "object") return false;

  const asset = value as Partial<ControlAudioAsset>;

  return (
    typeof asset.id === "string" &&
    typeof asset.trackId === "string" &&
    typeof asset.clipId === "string" &&
    typeof asset.recordedSampleRate === "number" &&
    typeof asset.lengthSamples === "number" &&
    typeof asset.peakBucketFrames === "number" &&
    Array.isArray(asset.peaks) &&
    asset.peaks.every(isPeak)
  );
}

export function createRecordingEndpoints(
  client: Client<paths>,
  guard: RequestGuard,
): RecordingEndpoints {
  return {
    async getRecordingAsset(assetId, requestOptions) {
      const { data, error, response } = await client.GET(
        "/recording/assets/{assetId}",
        {
          params: { path: { assetId } },
          ...(requestOptions?.signal !== undefined
            ? { signal: requestOptions.signal }
            : {}),
        },
      );

      if (data !== undefined && isAsset(data)) return data;

      return guard.fail(
        error,
        response.status,
        `GET /recording/assets/${assetId}`,
      );
    },
  };
}
