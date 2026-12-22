import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import { initialSnapshot, type AppSnapshot } from "./snapshot";
import type { Toast } from "./toast-types";
import type { AppStore } from "./store";

export interface AppState extends AppSnapshot {
  readonly toasts: readonly Toast[];
}

export const appStore = createStore<AppState>()(() => ({
  ...initialSnapshot(),
  toasts: [],
}));

let activeAppStore: AppStore | null = null;

export function setActiveAppStore(store: AppStore): void {
  activeAppStore = store;
}

export function useAppStore(): AppStore {
  if (activeAppStore === null)
    throw new Error("App store has not been initialized");

  return activeAppStore;
}

export function useAppSelector<T>(selector: (state: AppState) => T): T {
  return useStore(appStore, selector);
}
