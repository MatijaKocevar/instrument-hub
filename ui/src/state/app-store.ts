import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import { initialSnapshot, type AppSnapshot } from "./types/snapshot";
import type { Toast } from "./types/toast-types";

export interface AppState extends AppSnapshot {
  readonly toasts: readonly Toast[];
}

export const appStore = createStore<AppState>()(() => ({
  ...initialSnapshot(),
  toasts: [],
}));

export function useAppSelector<T>(selector: (state: AppState) => T): T {
  return useStore(appStore, selector);
}
