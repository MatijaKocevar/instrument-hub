import type { Client } from "openapi-fetch";

import type { RequestGuard } from "./client";
import type { paths } from "./schema";
import type {
  ControlAudioAsset,
  ControlRecordingActionResponse,
  ControlWaveformPeak,
} from "./types";

export interface RecordingEndpoints {
  getRecordingAsset(
    assetId: string,
    options?: { signal?: AbortSignal },
  ): Promise<ControlAudioAsset>;

  startRecording(options?: {
    signal?: AbortSignal;
  }): Promise<ControlRecordingActionResponse>;

  stopRecording(options?: {
    signal?: AbortSignal;
  }): Promise<ControlRecordingActionResponse>;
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

function isActionResponse(
  value: unknown,
): value is ControlRecordingActionResponse {
  if (value === null || typeof value !== "object") return false;

  const response = value as Partial<ControlRecordingActionResponse>;

  return (
    response.recording !== null &&
    typeof response.recording === "object" &&
    typeof response.recording.state === "string" &&
    typeof response.recording.active === "boolean" &&
    response.transport !== null &&
    typeof response.transport === "object" &&
    typeof response.transport.playing === "boolean" &&
    response.arrangement !== null &&
    typeof response.arrangement === "object" &&
    typeof response.arrangement.revision === "number"
  );
}

export function createRecordingEndpoints(
  client: Client<paths>,
  guard: RequestGuard,
): RecordingEndpoints {
  const recordAction = async (
    action: "start" | "stop",
    requestOptions?: { signal?: AbortSignal },
  ): Promise<ControlRecordingActionResponse> => {
    const { data, error, response } = await client.POST(
      action === "start" ? "/recording/start" : "/recording/stop",
      {
        body: {},
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      },
    );

    if (data !== undefined && isActionResponse(data)) return data;

    return guard.fail(
      error,
      response.status,
      action === "start" ? "POST /recording/start" : "POST /recording/stop",
    );
  };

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

    startRecording: (requestOptions) => recordAction("start", requestOptions),
    stopRecording: (requestOptions) => recordAction("stop", requestOptions),
  };
}
