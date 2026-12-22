import type { ControlApi } from "../../api/client";
import type { TokenStorage } from "../../features/pairing";
import type { AppSnapshot } from "../types/snapshot";
import type { ToastInput } from "../types/toast-types";

export interface ActionContext {
  readonly api: ControlApi;
  readonly now: () => number;
  readonly getSnapshot: () => AppSnapshot;
  readonly patch: (change: Partial<AppSnapshot>) => void;
  readonly notify: (input: ToastInput) => void;
  readonly storage: TokenStorage | null;
  readonly refresh: () => Promise<boolean>;
}

let current: ActionContext | null = null;

export function configureActionContext(context: ActionContext): void {
  current = context;
}

export function ctx(): ActionContext {
  if (current === null)
    throw new Error("Action context has not been configured");

  return current;
}
