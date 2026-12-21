import type { Client } from "openapi-fetch";

import type { RequestGuard } from "./client";
import type { paths } from "./schema";
import { isControlState } from "./state";
import type { ControlArrangementSnapshot, ControlState } from "./types";

export interface ArrangementTrackPatch {
  armed?: boolean;
  recordMode?: "midi" | "audio";
  overdub?: boolean;
}

export interface ArrangementEndpoints {
  getArrangement(options?: {
    signal?: AbortSignal;
  }): Promise<ControlArrangementSnapshot>;

  setArrangementActive(
    active: boolean,
    options?: { signal?: AbortSignal },
  ): Promise<ControlState>;

  patchArrangement(
    revision: number,
    patch: { snapTicks?: number; recordingLatencyCompensationMs?: number },
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  patchArrangementTrack(
    trackId: string,
    revision: number,
    patch: ArrangementTrackPatch,
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  undoArrangement(
    revision: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  redoArrangement(
    revision: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;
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

    async patchArrangement(revision, patch, requestOptions) {
      const { data, error, response } = await client.PATCH("/arrangement", {
        body: { revision, ...patch },
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      if (data !== undefined && isSnapshot(data)) return data;

      return guard.fail(error, response.status, "PATCH /arrangement");
    },

    async patchArrangementTrack(trackId, revision, patch, requestOptions) {
      const { data, error, response } = await client.PATCH(
        "/arrangement/tracks/{trackId}",
        {
          params: { path: { trackId } },
          body: { revision, ...patch },
          ...(requestOptions?.signal !== undefined
            ? { signal: requestOptions.signal }
            : {}),
        },
      );

      if (data !== undefined && isSnapshot(data)) return data;

      return guard.fail(
        error,
        response.status,
        `PATCH /arrangement/tracks/${trackId}`,
      );
    },

    async undoArrangement(revision, requestOptions) {
      const { data, error, response } = await client.POST("/arrangement/undo", {
        body: { revision },
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      if (data !== undefined && isSnapshot(data)) return data;

      return guard.fail(error, response.status, "POST /arrangement/undo");
    },

    async redoArrangement(revision, requestOptions) {
      const { data, error, response } = await client.POST("/arrangement/redo", {
        body: { revision },
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      if (data !== undefined && isSnapshot(data)) return data;

      return guard.fail(error, response.status, "POST /arrangement/redo");
    },
  };
}
