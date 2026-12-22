import { appStore } from "./app-store";
import type { Toast, ToastInput } from "./types/toast-types";

const MAX_VISIBLE = 5;
let nextToastId = 1;

function identity(input: ToastInput): string {
  return (
    input.key ??
    `${input.severity}\u0000${input.title}\u0000${input.detail ?? ""}`
  );
}

function cap(next: readonly Toast[]): readonly Toast[] {
  if (next.length <= MAX_VISIBLE) return next;

  let overflow = next.length - MAX_VISIBLE;
  const kept = next.filter((toast) => {
    if (overflow === 0 || toast.sticky) return true;

    overflow -= 1;
    return false;
  });

  return kept.length <= MAX_VISIBLE
    ? kept
    : kept.slice(kept.length - MAX_VISIBLE);
}

function commit(next: readonly Toast[]): void {
  appStore.setState({ toasts: cap(next) });
}

export function getToasts(): readonly Toast[] {
  return appStore.getState().toasts;
}

export function notify(input: ToastInput): void {
  const key = identity(input);
  const current = appStore.getState().toasts;
  const existing = current.find((toast) => toast.key === key);

  if (existing !== undefined) {
    const detail = input.detail ?? "";
    const repeat =
      existing.severity === input.severity &&
      existing.title === input.title &&
      existing.detail === detail
        ? existing.repeat + 1
        : 1;

    commit(
      current.map((toast) =>
        toast.key === key
          ? {
              ...toast,
              severity: input.severity,
              title: input.title,
              detail,
              meta: input.meta ?? "",
              sticky: input.sticky ?? false,
              repeat,
              updatedAt: Date.now(),
            }
          : toast,
      ),
    );

    return;
  }

  const toast: Toast = {
    id: nextToastId,
    key,
    severity: input.severity,
    title: input.title,
    detail: input.detail ?? "",
    meta: input.meta ?? "",
    sticky: input.sticky ?? false,
    repeat: 1,
    updatedAt: Date.now(),
  };

  nextToastId += 1;
  commit([...current, toast]);
}

export function resolveToast(key: string, input: ToastInput): void {
  const current = appStore.getState().toasts;

  if (!current.some((toast) => toast.key === key)) return;

  commit(
    current.map((toast) =>
      toast.key === key
        ? {
            ...toast,
            severity: input.severity,
            title: input.title,
            detail: input.detail ?? "",
            meta: input.meta ?? "",
            sticky: input.sticky ?? false,
            updatedAt: Date.now(),
          }
        : toast,
    ),
  );
}

export function dismissToast(id: number): void {
  const current = appStore.getState().toasts;

  if (!current.some((toast) => toast.id === id)) return;

  commit(current.filter((toast) => toast.id !== id));
}

export function dismissToastKey(key: string): void {
  const current = appStore.getState().toasts;

  if (!current.some((toast) => toast.key === key)) return;

  commit(current.filter((toast) => toast.key !== key));
}

export function clearToasts(): void {
  if (appStore.getState().toasts.length === 0) return;

  commit([]);
}
