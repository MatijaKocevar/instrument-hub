import type { Client } from "openapi-fetch";

import type { RequestGuard } from "./client";
import type { paths } from "./schema";
import { isControlState } from "./state";
import type {
  ControlArrangementClipCreate,
  ControlArrangementClipDuplicateRequest,
  ControlArrangementClipMoveRequest,
  ControlArrangementClipSplitRequest,
  ControlArrangementClipUpdate,
  ControlArrangementMidiNoteInput,
  ControlArrangementSnapshot,
  ControlArrangementSustainEvent,
  ControlState,
} from "./types";

export interface ArrangementTrackPatch {
  armed?: boolean;
  monitored?: boolean;
  recordMode?: "midi" | "audio";
  overdub?: boolean;
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

export type ArrangementClipCreateInput = DistributiveOmit<
  ControlArrangementClipCreate,
  "revision"
>;
export type ArrangementClipPatch = Omit<
  ControlArrangementClipUpdate,
  "revision"
>;
export type ArrangementClipMoveInput = Omit<
  ControlArrangementClipMoveRequest,
  "revision"
>;
export type ArrangementClipDuplicateInput = Omit<
  ControlArrangementClipDuplicateRequest,
  "revision"
>;

export type ArrangementNotePatch = {
  startTick?: number;
  durationTicks?: number;
  pitch?: number;
  velocity?: number;
  channel?: number;
};

export interface ArrangementNoteQuantizeInput {
  gridTicks: number;
  strength?: number;
  quantizeDurations?: boolean;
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

  createArrangementClip(
    revision: number,
    clip: ArrangementClipCreateInput,
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  updateArrangementClip(
    clipId: string,
    revision: number,
    patch: ArrangementClipPatch,
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  deleteArrangementClip(
    clipId: string,
    revision: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  splitArrangementClip(
    clipId: string,
    revision: number,
    split: Omit<ControlArrangementClipSplitRequest, "revision">,
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  duplicateArrangementClip(
    clipId: string,
    revision: number,
    options: ArrangementClipDuplicateInput,
    requestOptions?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  moveArrangementClip(
    clipId: string,
    revision: number,
    move: ArrangementClipMoveInput,
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  replaceArrangementClipNotes(
    clipId: string,
    revision: number,
    notes: readonly ControlArrangementMidiNoteInput[],
    sustain?: readonly ControlArrangementSustainEvent[],
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  addArrangementClipNote(
    clipId: string,
    revision: number,
    note: ControlArrangementMidiNoteInput,
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  updateArrangementClipNote(
    clipId: string,
    noteId: string,
    revision: number,
    patch: ArrangementNotePatch,
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  deleteArrangementClipNote(
    clipId: string,
    noteId: string,
    revision: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;

  quantizeArrangementClipNotes(
    clipId: string,
    revision: number,
    quantize: ArrangementNoteQuantizeInput,
    options?: { signal?: AbortSignal },
  ): Promise<ControlArrangementSnapshot>;
}

export function isArrangementSnapshot(
  value: unknown,
): value is ControlArrangementSnapshot {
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
  const requestOptions = (signal?: AbortSignal) =>
    signal !== undefined ? { signal } : {};

  return {
    async getArrangement(options) {
      const { data, error, response } = await client.GET("/arrangement", {
        ...requestOptions(options?.signal),
      });

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(error, response.status, "GET /arrangement");
    },

    async setArrangementActive(active, options) {
      const { data, error, response } = await client.POST("/arrangement", {
        body: { active },
        ...requestOptions(options?.signal),
      });

      if (data !== undefined && isControlState(data)) return data;

      return guard.fail(error, response.status, "POST /arrangement");
    },

    async patchArrangement(revision, patch, options) {
      const { data, error, response } = await client.PATCH("/arrangement", {
        body: { revision, ...patch },
        ...requestOptions(options?.signal),
      });

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(error, response.status, "PATCH /arrangement");
    },

    async patchArrangementTrack(trackId, revision, patch, options) {
      const { data, error, response } = await client.PATCH(
        "/arrangement/tracks/{trackId}",
        {
          params: { path: { trackId } },
          body: { revision, ...patch },
          ...requestOptions(options?.signal),
        },
      );

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(
        error,
        response.status,
        `PATCH /arrangement/tracks/${trackId}`,
      );
    },

    async undoArrangement(revision, options) {
      const { data, error, response } = await client.POST("/arrangement/undo", {
        body: { revision },
        ...requestOptions(options?.signal),
      });

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(error, response.status, "POST /arrangement/undo");
    },

    async redoArrangement(revision, options) {
      const { data, error, response } = await client.POST("/arrangement/redo", {
        body: { revision },
        ...requestOptions(options?.signal),
      });

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(error, response.status, "POST /arrangement/redo");
    },

    async createArrangementClip(revision, clip, options) {
      const { data, error, response } = await client.POST(
        "/arrangement/clips",
        {
          body: { ...clip, revision } as ControlArrangementClipCreate,
          ...requestOptions(options?.signal),
        },
      );

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(error, response.status, "POST /arrangement/clips");
    },

    async updateArrangementClip(clipId, revision, patch, options) {
      const { data, error, response } = await client.PATCH(
        "/arrangement/clips/{id}",
        {
          params: { path: { id: clipId } },
          body: { ...patch, revision } as ControlArrangementClipUpdate,
          ...requestOptions(options?.signal),
        },
      );

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(
        error,
        response.status,
        `PATCH /arrangement/clips/${clipId}`,
      );
    },

    async deleteArrangementClip(clipId, revision, options) {
      const { data, error, response } = await client.DELETE(
        "/arrangement/clips/{id}",
        {
          params: { path: { id: clipId } },
          body: { revision },
          ...requestOptions(options?.signal),
        },
      );

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(
        error,
        response.status,
        `DELETE /arrangement/clips/${clipId}`,
      );
    },

    async splitArrangementClip(clipId, revision, split, options) {
      const { data, error, response } = await client.POST(
        "/arrangement/clips/{id}/split",
        {
          params: { path: { id: clipId } },
          body: {
            ...split,
            revision,
          } satisfies ControlArrangementClipSplitRequest,
          ...requestOptions(options?.signal),
        },
      );

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(
        error,
        response.status,
        `POST /arrangement/clips/${clipId}/split`,
      );
    },

    async duplicateArrangementClip(clipId, revision, duplicate, options) {
      const { data, error, response } = await client.POST(
        "/arrangement/clips/{id}/duplicate",
        {
          params: { path: { id: clipId } },
          body: {
            ...duplicate,
            revision,
          } satisfies ControlArrangementClipDuplicateRequest,
          ...requestOptions(options?.signal),
        },
      );

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(
        error,
        response.status,
        `POST /arrangement/clips/${clipId}/duplicate`,
      );
    },

    async moveArrangementClip(clipId, revision, move, options) {
      const { data, error, response } = await client.POST(
        "/arrangement/clips/{id}/move",
        {
          params: { path: { id: clipId } },
          body: {
            ...move,
            revision,
          } satisfies ControlArrangementClipMoveRequest,
          ...requestOptions(options?.signal),
        },
      );

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(
        error,
        response.status,
        `POST /arrangement/clips/${clipId}/move`,
      );
    },

    async replaceArrangementClipNotes(
      clipId,
      revision,
      notes,
      sustain,
      options,
    ) {
      const { data, error, response } = await client.PUT(
        "/arrangement/clips/{id}/notes",
        {
          params: { path: { id: clipId } },
          body: {
            revision,
            notes: [...notes],
            ...(sustain !== undefined ? { sustain: [...sustain] } : {}),
          },
          ...requestOptions(options?.signal),
        },
      );

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(
        error,
        response.status,
        `PUT /arrangement/clips/${clipId}/notes`,
      );
    },

    async addArrangementClipNote(clipId, revision, note, options) {
      const { data, error, response } = await client.POST(
        "/arrangement/clips/{id}/notes",
        {
          params: { path: { id: clipId } },
          body: { revision, note },
          ...requestOptions(options?.signal),
        },
      );

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(
        error,
        response.status,
        `POST /arrangement/clips/${clipId}/notes`,
      );
    },

    async updateArrangementClipNote(clipId, noteId, revision, patch, options) {
      const { data, error, response } = await client.PATCH(
        "/arrangement/clips/{id}/notes/{noteId}",
        {
          params: { path: { id: clipId, noteId } },
          body: { revision, ...patch },
          ...requestOptions(options?.signal),
        },
      );

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(
        error,
        response.status,
        `PATCH /arrangement/clips/${clipId}/notes/${noteId}`,
      );
    },

    async deleteArrangementClipNote(clipId, noteId, revision, options) {
      const { data, error, response } = await client.DELETE(
        "/arrangement/clips/{id}/notes/{noteId}",
        {
          params: { path: { id: clipId, noteId } },
          body: { revision },
          ...requestOptions(options?.signal),
        },
      );

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(
        error,
        response.status,
        `DELETE /arrangement/clips/${clipId}/notes/${noteId}`,
      );
    },

    async quantizeArrangementClipNotes(clipId, revision, quantize, options) {
      const { data, error, response } = await client.POST(
        "/arrangement/clips/{id}/notes/quantize",
        {
          params: { path: { id: clipId } },
          body: {
            revision,
            gridTicks: quantize.gridTicks,
            strength: quantize.strength ?? 1,
            quantizeDurations: quantize.quantizeDurations ?? false,
          },
          ...requestOptions(options?.signal),
        },
      );

      if (data !== undefined && isArrangementSnapshot(data)) return data;

      return guard.fail(
        error,
        response.status,
        `POST /arrangement/clips/${clipId}/notes/quantize`,
      );
    },
  };
}
