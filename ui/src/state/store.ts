import type { ControlApi, ControlState } from "../api/client";
import { configureActionContext } from "./runtime/action-context";
import { appStore } from "./app-store";
import { notify, resolveToast } from "./toasts";
import { resolveAppStoreOptions, type AppStoreOptions } from "./types/options";
import { preservePendingArm } from "./actions/patch-arm";
import { preservePendingPatchUpdate } from "./actions/patch-update";
import { preservePendingMasterVolume } from "./actions/master-volume";
import { preservePendingTrack } from "./actions/track";
import { preservePendingTransport } from "./actions/transport";
import {
  configurePollLoop,
  refreshPoll,
  retryDelayMs as pollRetryDelayMs,
  startPolling,
  stopPolling,
} from "./runtime/poll-loop";
import { refreshSnapshot } from "./runtime/refresh";
import type { AppSnapshot } from "./types/snapshot";
import {
  configureStateSync,
  startStateSync,
  stopStateSync,
} from "./runtime/state-sync";
import {
  configureLiveRecordingSync,
  startLiveRecordingSync,
  stopLiveRecordingSync,
} from "./runtime/live-recording-sync";

export type { AppStoreOptions } from "./types/options";
export type { AppSnapshot, ConnectionPhase } from "./types/snapshot";
export type { Toast, ToastInput, ToastSeverity } from "./types/toast-types";

let api: ControlApi | null = null;
let now: () => number = () => Date.now();

export function initializeAppStore(
  nextApi: ControlApi,
  options: AppStoreOptions = {},
): void {
  api = nextApi;
  const resolved = resolveAppStoreOptions(options);
  now = resolved.now;

  configureActionContext({
    api: nextApi,
    now: resolved.now,
    getSnapshot: () => appStore.getState(),
    patch: (change) => {
      appStore.setState(change);
    },
    notify,
    storage: resolved.storage,
    refresh: () => refresh(),
  });

  configurePollLoop(
    resolved,
    () => load(),
    () => appStore.getState().failedAttempts,
  );

  configureStateSync({
    baseUrl: nextApi.baseUrl,
    socketFactory: resolved.stateSocketFactory,
    reconnectBaseMs: resolved.retryBaseMs,
    reconnectMaxMs: resolved.retryMaxMs,
    currentState: () => appStore.getState().state,
    applyState: (state) => {
      appStore.setState({
        phase: "ready",
        state: withPendingState(state),
        error: null,
        unauthorized: false,
        failedAttempts: 0,
        updatedAt: resolved.now(),
      });
    },
    onLiveChange: (live) => {
      if (appStore.getState().live !== live) appStore.setState({ live });
    },
    onAuxiliaryChange: () => {
      void refresh();
    },
  });

  configureLiveRecordingSync({
    baseUrl: nextApi.baseUrl,
    socketFactory: resolved.stateSocketFactory,
    reconnectBaseMs: resolved.retryBaseMs,
    reconnectMaxMs: resolved.retryMaxMs,
  });
}

export function getSnapshot(): AppSnapshot {
  return appStore.getState();
}

export function baseUrl(): string {
  if (api === null) throw new Error("App store has not been initialized");
  return api.baseUrl;
}

export function token(): string | null {
  return api?.token ?? null;
}

export function refresh(): Promise<boolean> {
  return refreshPoll();
}

export async function refreshLiveState(): Promise<void> {
  if (api === null) return;

  try {
    const incoming = await api.getState();
    const current = appStore.getState().state;

    if (
      current === null ||
      incoming.revision >= current.revision ||
      incoming.uptimeMs < current.uptimeMs
    )
      appStore.setState({
        state: withPendingState(incoming),
        phase: "ready",
        updatedAt: now(),
      });
  } catch {}
}

export function start(): void {
  startPolling();
  startStateSync();
  startLiveRecordingSync();
}

export function stop(): void {
  stopStateSync();
  stopLiveRecordingSync();
  stopPolling();
}

export function retryDelayMs(): number {
  return pollRetryDelayMs();
}

async function load(): Promise<boolean> {
  if (api === null) return false;

  return refreshSnapshot({
    api,
    now,
    getSnapshot: () => appStore.getState(),
    patch: (change) => {
      appStore.setState(change);
    },
    notify,
    resolveToast,
    preservePending: (state) => withPendingState(state),
  });
}

function withPendingState(state: ControlState): ControlState {
  let merged = preservePendingArm(state);

  merged = preservePendingMasterVolume(merged);
  merged = preservePendingTrack(merged);
  merged = preservePendingPatchUpdate(merged);

  return preservePendingTransport(merged);
}
