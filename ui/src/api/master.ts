import type { Client } from "openapi-fetch";

import type { RequestGuard } from "./client";
import { requireFxChain } from "./fx";
import type { paths } from "./schema";
import type {
  ControlFxChain,
  ControlFxInsertRequest,
  ControlFxInsertUpdate,
  ControlSettings,
} from "./types";

export interface MasterEndpoints {
  setMasterGain(
    gain: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlSettings>;

  setMasterBalance(
    balance: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlSettings>;

  setMasterLimiterThreshold(
    thresholdDb: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlSettings>;

  getMasterFxChain(options?: { signal?: AbortSignal }): Promise<ControlFxChain>;

  addMasterFxInsert(
    insert: ControlFxInsertRequest,
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxChain>;

  replaceMasterFxChain(
    chain: readonly ControlFxInsertRequest[],
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxChain>;

  updateMasterFxInsert(
    index: number,
    update: ControlFxInsertUpdate,
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxChain>;

  removeMasterFxInsert(
    index: number,
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxChain>;

  reorderMasterFxChain(
    order: readonly number[],
    options?: { signal?: AbortSignal },
  ): Promise<ControlFxChain>;

  clearMasterFxChain(options?: {
    signal?: AbortSignal;
  }): Promise<ControlFxChain>;
}

function isSettings(value: unknown): value is ControlSettings {
  if (value === null || typeof value !== "object") return false;

  const candidate = value as Partial<ControlSettings>;

  return (
    typeof candidate.masterGain === "number" &&
    typeof candidate.masterBalance === "number" &&
    typeof candidate.masterLimiterThresholdDb === "number" &&
    typeof candidate.inputGain === "number" &&
    typeof candidate.midiChannel === "number" &&
    typeof candidate.metronome === "boolean"
  );
}

function requireSettings(
  guard: RequestGuard,
  data: ControlSettings | undefined,
  error: unknown,
  status: number,
  what: string,
): ControlSettings {
  if (data !== undefined) {
    if (!isSettings(data))
      return guard.reject(`${what} returned an unsupported payload`, status);

    return data;
  }

  return guard.fail(error, status, what);
}

export function createMasterEndpoints(
  client: Client<paths>,
  guard: RequestGuard,
): MasterEndpoints {
  return {
    async setMasterGain(gain, requestOptions) {
      const { data, error, response } = await client.POST("/settings", {
        body: { masterGain: gain },
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireSettings(
        guard,
        data,
        error,
        response.status,
        "POST /settings (masterGain)",
      );
    },

    async setMasterBalance(balance, requestOptions) {
      const { data, error, response } = await client.POST("/settings", {
        body: { masterBalance: balance },
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireSettings(
        guard,
        data,
        error,
        response.status,
        "POST /settings (masterBalance)",
      );
    },

    async setMasterLimiterThreshold(thresholdDb, requestOptions) {
      const { data, error, response } = await client.POST("/settings", {
        body: { masterLimiterThresholdDb: thresholdDb },
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireSettings(
        guard,
        data,
        error,
        response.status,
        "POST /settings (masterLimiterThresholdDb)",
      );
    },

    async getMasterFxChain(requestOptions) {
      const { data, error, response } = await client.GET("/master/fx", {
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireFxChain(
        guard,
        data,
        error,
        response.status,
        "GET /master/fx",
      );
    },

    async addMasterFxInsert(insert, requestOptions) {
      const { data, error, response } = await client.POST("/master/fx", {
        body: insert,
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireFxChain(
        guard,
        data,
        error,
        response.status,
        "POST /master/fx",
      );
    },

    async replaceMasterFxChain(chain, requestOptions) {
      const { data, error, response } = await client.PUT("/master/fx", {
        body: { chain: [...chain] },
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireFxChain(
        guard,
        data,
        error,
        response.status,
        "PUT /master/fx",
      );
    },

    async updateMasterFxInsert(index, update, requestOptions) {
      const { data, error, response } = await client.PATCH(
        "/master/fx/{index}",
        {
          params: { path: { index } },
          body: update,
          ...(requestOptions?.signal !== undefined
            ? { signal: requestOptions.signal }
            : {}),
        },
      );

      return requireFxChain(
        guard,
        data,
        error,
        response.status,
        `PATCH /master/fx/${String(index)}`,
      );
    },

    async removeMasterFxInsert(index, requestOptions) {
      const { data, error, response } = await client.DELETE(
        "/master/fx/{index}",
        {
          params: { path: { index } },
          ...(requestOptions?.signal !== undefined
            ? { signal: requestOptions.signal }
            : {}),
        },
      );

      return requireFxChain(
        guard,
        data,
        error,
        response.status,
        `DELETE /master/fx/${String(index)}`,
      );
    },

    async reorderMasterFxChain(order, requestOptions) {
      const { data, error, response } = await client.POST(
        "/master/fx/reorder",
        {
          body: { order: [...order] },
          ...(requestOptions?.signal !== undefined
            ? { signal: requestOptions.signal }
            : {}),
        },
      );

      return requireFxChain(
        guard,
        data,
        error,
        response.status,
        "POST /master/fx/reorder",
      );
    },

    async clearMasterFxChain(requestOptions) {
      const { data, error, response } = await client.DELETE("/master/fx", {
        ...(requestOptions?.signal !== undefined
          ? { signal: requestOptions.signal }
          : {}),
      });

      return requireFxChain(
        guard,
        data,
        error,
        response.status,
        "DELETE /master/fx",
      );
    },
  };
}
