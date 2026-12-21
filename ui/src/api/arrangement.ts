import type { Client } from "openapi-fetch";

import type { RequestGuard } from "./client";
import type { paths } from "./schema";
import { isControlState } from "./state";
import type { ControlArrangementSnapshot, ControlState } from "./types";

export interface ArrangementEndpoints {
  getArrangement(options?: {
    signal?: AbortSignal;
  }): Promise<ControlArrangementSnapshot>;

  setArrangementActive(
    active: boolean,
    options?: { signal?: AbortSignal },
  ): Promise<ControlState>;
}

function isSnapshot(value: unknown): value is ControlArrangementSnapshot {
  if (value === null || typeof value !== "object") return false;

  const candidate = value as Partial<ControlArrangementSnapshot>;

  return (
    typeof candidate.active === "boolean" &&
    typeof candidate.ready === "boolean" &&
    typeof candidate.playbackState === "string" &&
    typeof candidate.playbackError === "string" &&
    typeof candidate.revision === "number" &&
    typeof candidate.ppqTicksPerQuarterNote === "number" &&
    typeof candidate.settings === "object" &&
    candidate.settings !== null &&
    typeof candidate.transport === "object" &&
    candidate.transport !== null &&
    Array.isArray(candidate.tracks) &&
    candidate.tracks.every(
      (track) =>
        track !== null &&
        typeof track === "object" &&
        typeof track.id === "string" &&
        typeof track.index === "number" &&
        typeof track.name === "string",
    ) &&
    Array.isArray(candidate.clips) &&
    candidate.clips.every(
      (clip) =>
        clip !== null &&
        typeof clip === "object" &&
        typeof clip.id === "string" &&
        typeof clip.trackId === "string" &&
        (clip.type === "midi" || clip.type === "audio") &&
        typeof clip.startTick === "number" &&
        typeof clip.lengthTicks === "number" &&
        typeof clip.name === "string" &&
        typeof clip.colour === "string" &&
        typeof clip.muted === "boolean",
    ) &&
    Array.isArray(candidate.audioAssets)
  );
}

export function createArrangementEndpoints(
  client: Client<paths>,
  guard: RequestGuard,
): ArrangementEndpoints {
  return {
    async getArrangement(requestOptions) {
      const { data, error, response } = await client.GET("/arrangement", {
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      if (data !== undefined && isSnapshot(data)) return data;

      return guard.fail(error, response.status, "GET /arrangement");
    },

    async setArrangementActive(active, requestOptions) {
      const { data, error, response } = await client.POST("/arrangement", {
        body: { active },
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      if (data !== undefined && isControlState(data)) return data;

      return guard.fail(error, response.status, "POST /arrangement");
    },
  };
}
